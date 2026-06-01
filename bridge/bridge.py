#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Arduino(시리얼) -> 회차별 min/avg/max 계산 -> Spring 서버로 회차 요약 전송
- 시리얼 라인 포맷: {"t":1234,"value":678}  # t=아두이노 millis(), value=ADC 또는 보정값(float 가능)
- 세션 구분: 값이 QUIET_GAP_SEC 이상 끊기면 회차 종료로 간주 (또는 event:end 지원)
"""

import json
import time
import sys
from statistics import mean
from typing import Optional, List

import requests
import serial

# ====== 사용자 환경 설정 ======
SERIAL_PORT = "COM4"                # macOS: "/dev/tty.usbmodemXXXX" / Linux: "/dev/ttyACM0"
BAUD = 9600
BASE_URL = "http://localhost:8080/measurement"
SESSION_ENDPOINT = "/save"  # POST
PATIENT_ID = 1

# JWT 쓰면 여기에 넣으세요 (없으면 None 유지)
JWT_TOKEN: Optional[str] = None   # 예: "eyJhbGciOi..."

# 샘플이 이 시간(초) 이상 안 들어오면 회차 종료로 간주
QUIET_GAP_SEC = 4.0

# 과도한 회차 길이 방지: 이 시간이 지나면 강제 종료(초). 원치 않으면 None.
MAX_SESSION_SEC: Optional[float] = 10 * 60.0

# 선택: ADC(raw) -> kgf 보정 (y = SLOPE * raw + OFFSET). 보정 안 할 거면 None.
CAL_SLOPE: Optional[float] = None  # 예: 0.0123
CAL_OFFSET: Optional[float] = None # 예: -1.7

# 요약 계산에서 제외할 최소값(kgf). 이 값 미만은 노이즈로 간주해 min/avg/max에서 제외
SUMMARY_MIN_KG = 0.01

# 콘솔 로그 줄이기: N개마다 한 번씩 진행 상황 출력
LOG_EVERY_N = 25
# ==============================


def now_epoch_ms() -> int:
    return int(time.time() * 1000)


def raw_to_kgf(raw: float) -> float:
    """아두이노에서 온 value를 kgf 스케일로 변환 (보정 미설정 시 원값 사용)."""
    if CAL_SLOPE is None or CAL_OFFSET is None:
        return float(raw)
    return CAL_SLOPE * float(raw) + CAL_OFFSET


class SessionAccumulator:
    """한 회차 동안 들어온 샘플을 모으고 min/avg/max(kgf)를 계산"""
    def __init__(self):
        self.kgfs: List[float] = []
        self.last_sample_epoch: Optional[float] = None
        self.start_epoch: Optional[float] = None

    def add_value(self, v: float):
        kgf = raw_to_kgf(v)
        self.kgfs.append(kgf)
        now = time.time()
        if self.start_epoch is None:
            self.start_epoch = now
        self.last_sample_epoch = now

    def should_end(self) -> bool:
        if self.last_sample_epoch is None:
            return False
        gap = time.time() - self.last_sample_epoch
        if gap >= QUIET_GAP_SEC:
            return True
        if MAX_SESSION_SEC and self.start_epoch:
            if (time.time() - self.start_epoch) >= MAX_SESSION_SEC:
                return True
        return False

    def summary(self):
        if not self.kgfs:
            return None
        # ✅ 작은 값(노이즈) 제외하고 요약
        vals = [v for v in self.kgfs if v >= SUMMARY_MIN_KG]
        if not vals:
            return None
        return {
            "min_w": float(min(vals)),
            "avg_w": float(mean(vals)),
            "max_w": float(max(vals)),
        }

    def reset(self):
        self.kgfs.clear()
        self.last_sample_epoch = None
        self.start_epoch = None


def post_session_summary(base_url: str, patient_id: int, min_w: float, avg_w: float, max_w: float):
    url = base_url.rstrip("/") + SESSION_ENDPOINT
    payload = {
        "patientId": patient_id,
        "min_w": float(min_w),
        "avg_w": float(avg_w),
        "max_w": float(max_w),
        "finishedAtEpochMs": now_epoch_ms(),  # PC 시계 기준(UTC)
    }
    headers = {"Content-Type": "application/json"}
    if JWT_TOKEN:
        headers["Authorization"] = f"Bearer {JWT_TOKEN}"

    r = requests.post(url, json=payload, headers=headers, timeout=5)
    r.raise_for_status()
    return r


def main():
    print(f"[bridge] open serial: {SERIAL_PORT} @ {BAUD}")
    print(f"[bridge] POST target : {BASE_URL}{SESSION_ENDPOINT} (patientId={PATIENT_ID})")
    if CAL_SLOPE is None or CAL_OFFSET is None:
        print("[bridge] CALIBRATION: (none) 아두이노 value를 그대로 사용합니다. (상대값/이미보정값)")
    else:
        print(f"[bridge] CALIBRATION: kgf = {CAL_SLOPE} * raw + {CAL_OFFSET}")
    print(f"[bridge] SUMMARY_MIN_KG = {SUMMARY_MIN_KG} (요약에서 이 값 미만은 제외)")

    acc = SessionAccumulator()
    line_count = 0

    while True:
        try:
            # 시리얼 포트 오픈 (끊기면 재시도)
            with serial.Serial(SERIAL_PORT, BAUD, timeout=1) as ser:
                print("[bridge] serial connected.")
                while True:
                    rawline = ser.readline()
                    if not rawline:
                        # 타임아웃; 세션 종료 조건 체크
                        if acc.should_end():
                            s = acc.summary()
                            if s:
                                print(f"[bridge] session END -> min:{s['min_w']:.3f} avg:{s['avg_w']:.3f} max:{s['max_w']:.3f}")
                                try:
                                    post_session_summary(BASE_URL, PATIENT_ID, s["min_w"], s["avg_w"], s["max_w"])
                                    print("[bridge] -> server posted OK")
                                except Exception as e:
                                    print(f"[bridge] post failed: {e}")
                            else:
                                print("[bridge] session END -> (유효값 없음; 요약 생략)")
                            acc.reset()
                        continue

                    line = rawline.decode("utf-8", errors="ignore").strip()
                    if not line:
                        continue

                    # event 신호 지원(선택): {"event":"end"}
                    try:
                        obj = json.loads(line)
                    except Exception:
                        # JSON이 아니면 무시
                        continue

                    if isinstance(obj, dict) and obj.get("event") == "end":
                        # 강제 회차 종료
                        s = acc.summary()
                        if s:
                            print(f"[bridge] session END(event) -> min:{s['min_w']:.3f} avg:{s['avg_w']:.3f} max:{s['max_w']:.3f}")
                            try:
                                post_session_summary(BASE_URL, PATIENT_ID, s["min_w"], s["avg_w"], s["max_w"])
                                print("[bridge] -> server posted OK")
                            except Exception as e:
                                print(f"[bridge] post failed: {e}")
                        else:
                            print("[bridge] session END(event) -> (유효값 없음; 요약 생략)")
                        acc.reset()
                        continue

                    # 일반 샘플: {"t":..., "value":...}
                    if "value" in obj:
                        try:
                            # ✅ float로 파싱 (아두이노가 소수 전송)
                            val = float(obj["value"])
                            acc.add_value(val)
                            line_count += 1
                            if line_count % LOG_EVERY_N == 0:
                                print(f"[bridge] samples: {line_count}  (latest value={val})")
                        except Exception:
                            # value 타입 이상 등
                            continue

                    # 매 루프에서 종료 조건 체크
                    if acc.should_end():
                        s = acc.summary()
                        if s:
                            print(f"[bridge] session END -> min:{s['min_w']:.3f} avg:{s['avg_w']:.3f} max:{s['max_w']:.3f}")
                            try:
                                post_session_summary(BASE_URL, PATIENT_ID, s["min_w"], s["avg_w"], s["max_w"])
                                print("[bridge] -> server posted OK")
                            except Exception as e:
                                print(f"[bridge] post failed: {e}")
                        else:
                            print("[bridge] session END -> (유효값 없음; 요약 생략)")
                        acc.reset()

        except serial.SerialException as e:
            print(f"[bridge] serial error: {e}; 3초 후 재시도")
            time.sleep(3)
        except KeyboardInterrupt:
            print("\n[bridge] 종료합니다.")
            break
        except Exception as e:
            print(f"[bridge] unexpected error: {e}; 2초 후 재시도")
            time.sleep(2)


if __name__ == "__main__":
    # CLI 인자로 환자ID/포트 바꾸기: python bridge.py 2 /dev/ttyACM0
    if len(sys.argv) >= 2:
        try:
            PATIENT_ID = int(sys.argv[1])
        except Exception:
            pass
    if len(sys.argv) >= 3:
        SERIAL_PORT = sys.argv[2]
    main()
