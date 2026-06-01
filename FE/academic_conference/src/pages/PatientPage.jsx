// src/pages/PatientPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./PatientPage.css";

/* ========= 공용 ========= */
const BASE = "/api";

function toIsoDateOnly(s) {
  if (!s) return "";
  const t = String(s);
  return t.length >= 10 ? t.slice(0, 10) : t;
}
function toKDate(iso) {
  try {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${y}.${m}.${d}`;
  } catch {
    return iso;
  }
}

/* attempts가 없으면 count/min/avg/max로 복원 (숫자배열 버전) */
function rebuildAttemptsFromSummary(row) {
  const { count = 0, min_w, avg_w, max_w } = row;
  if (!count) return [];
  if (count === 1) return [avg_w ?? min_w ?? max_w ?? 0];
  if (count === 2) return [min_w ?? avg_w ?? 0, max_w ?? avg_w ?? 0];
  if (count === 3)
    return [min_w ?? avg_w ?? 0, avg_w ?? 0, max_w ?? avg_w ?? 0];
  const baseMin = min_w ?? avg_w ?? 0;
  const baseAvg = avg_w ?? baseMin;
  const baseMax = max_w ?? baseAvg;
  const arr = [baseMin, baseAvg, baseMax];
  while (arr.length < count) arr.push(baseAvg);
  return arr.slice(0, count);
}

/* 누적 통계 (숫자배열용) */
function cumulativeStats(values) {
  const out = [];
  let sum = 0,
    min = Infinity,
    max = -Infinity;
  for (let i = 0; i < values.length; i++) {
    const v = Number(values[i]);
    if (!Number.isFinite(v)) continue;
    sum += v;
    min = Math.min(min, v);
    max = Math.max(max, v);
    out.push({
      n: i + 1,
      min,
      avg: Math.round((sum / (i + 1)) * 10) / 10,
      max,
    });
  }
  return out;
}

/* ========= API ========= */
/* instant를 날짜별로 묶기 */
async function apiInstantMap(patientId) {
  const url = `${BASE}/measurement/instant/all?patientId=${encodeURIComponent(
    patientId
  )}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    console.error("[instant/all] HTTP", res.status, txt);
    throw new Error("instant 불러오기 실패");
  }
  const arr = await res.json();

  const map = new Map();
  (Array.isArray(arr) ? arr : []).forEach((r, idx) => {
    const date = toIsoDateOnly(
      r.measurement_date ??
        r.measurementDate ??
        r.measureDate ??
        r.createdAt ??
        r.date
    );
    if (!date) return;

    const row = {
      id: r.mi_id ?? idx,
      min_w: Number(r.min_w ?? 0),
      avg_w: Number(r.avg_w ?? 0),
      max_w: Number(r.max_w ?? 0),
    };

    if (!map.has(date)) map.set(date, []);
    map.get(date).push(row);
  });

  // 날짜별 정렬
  for (const [date, list] of map.entries()) {
    list.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  }

  return map;
}

async function apiDailyRows(patientId) {
  const url = `${BASE}/measurement/daily/all?patientId=${encodeURIComponent(
    patientId
  )}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    console.error("[daily/all] HTTP", res.status, txt);
    throw new Error("daily 불러오기 실패");
  }
  const arr = await res.json();
  return (Array.isArray(arr) ? arr : []).map((r) => ({
    date: toIsoDateOnly(r.measurementDate ?? r.measureDate ?? r.date ?? r.day),
    count: r.measureCount ?? r.count ?? r.cnt ?? 0,
    min_w: r.min_w ?? r.min ?? r.minW ?? 0,
    max_w: r.max_w ?? r.max ?? r.maxW ?? 0,
    avg_w: r.avg_w ?? r.avg ?? r.avgW ?? 0,
  }));
}

/* ========= 차트 ========= */
function AvgLineChart({ rows, height = 160, onHoverPoint, onLeave }) {
  const width = 560;
  const pad = 22;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const ys = rows.map((r) => r.avg_w ?? 0);
  const minY = Math.min(...ys, 0);
  const maxY = Math.max(...ys, 1);

  const xScale = (i) =>
    (rows.length <= 1 ? innerW / 2 : (i / (rows.length - 1)) * innerW) + pad;
  const yScale = (v) => pad + (1 - (v - minY) / (maxY - minY || 1)) * innerH;

  const pathD = rows.length
    ? rows
        .map(
          (r, i) => `${i === 0 ? "M" : "L"}${xScale(i)},${yScale(r.avg_w ?? 0)}`
        )
        .join(" ")
    : "";

  return (
    <div className="pp-chartWrap">
      <svg viewBox={`0 0 ${width} ${height}`} className="pp-chart">
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          className="pp-axis"
        />
        <line
          x1={pad}
          y1={pad}
          x2={pad}
          y2={height - pad}
          className="pp-axis"
        />

        {rows.map((r, i) => (
          <text
            key={i}
            x={xScale(i)}
            y={height - pad + 13}
            textAnchor="middle"
            className="pp-xlabel"
          >
            {String(r.date).slice(5)}
          </text>
        ))}

        {Array.from({ length: 4 }).map((_, i) => {
          const v = minY + ((3 - i) / 3) * (maxY - minY);
          const y = yScale(v);
          return (
            <g key={i}>
              <line
                x1={pad - 4}
                y1={y}
                x2={width - pad}
                y2={y}
                className="pp-grid"
              />
              <text x={pad - 8} y={y + 2} textAnchor="end" className="pp-ytick">
                {Math.round(v)}
              </text>
            </g>
          );
        })}

        <path d={pathD} className="pp-line" fill="none" />

        {rows.map((r, i) => {
          const cx = xScale(i);
          const cy = yScale(r.avg_w ?? 0);
          const t = Math.max(0, Math.min(1, (cx - pad) / innerW));
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={3.5}
              className="pp-dot"
              onMouseEnter={() =>
                onHoverPoint?.({
                  index: i,
                  x: cx,
                  y: cy,
                  width,
                  height,
                  place: t < 0.25 ? "left" : t > 0.75 ? "right" : "center",
                })
              }
              onMouseLeave={() => onLeave?.()}
            />
          );
        })}
      </svg>
    </div>
  );
}

/* ========= 메인 페이지 ========= */
export default function PatientPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ 여기서만 patientId를 받는다
  const params = new URLSearchParams(location.search);
  const qsId = params.get("patientId"); // 예: /patient?patientId=4 → "4"

  // 쿼리가 없으면 그냥 안내만 띄운다
  const patientId = qsId ? String(qsId).trim() : null;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState(null);
  const [toast, setToast] = useState("");

  /* ===== 데이터 로드 ===== */
  useEffect(() => {
    if (!patientId) {
      setRows([]);
      setLoading(false);
      return;
    }

    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const [dailyRows, instantMap] = await Promise.all([
          apiDailyRows(patientId),
          apiInstantMap(patientId),
        ]);

        const merged = dailyRows.map((d) => {
          let attempts = instantMap.get(d.date);

          if (!attempts) {
            const hit = Array.from(instantMap.entries()).find(([k]) =>
              k.trim().startsWith(d.date)
            );
            if (hit) attempts = hit[1];
          }

          if (!attempts) {
            const nums = rebuildAttemptsFromSummary(d);
            const cnt = nums.length;
            const min_w = cnt ? Math.min(...nums) : d.min_w ?? 0;
            const max_w = cnt ? Math.max(...nums) : d.max_w ?? 0;
            const avg_w = cnt
              ? Math.round((nums.reduce((a, b) => a + b, 0) / cnt) * 10) / 10
              : d.avg_w ?? 0;
            return {
              ...d,
              attempts: nums,
              count: cnt,
              min_w,
              max_w,
              avg_w,
            };
          }

          if (attempts.length && typeof attempts[0] === "object") {
            const cnt = attempts.length;
            const min_w = Math.min(...attempts.map((a) => a.min_w));
            const max_w = Math.max(...attempts.map((a) => a.max_w));
            const avg_w =
              Math.round(
                (attempts.reduce((s, a) => s + a.avg_w, 0) / cnt) * 10
              ) / 10;
            return {
              ...d,
              attempts,
              count: cnt,
              min_w,
              max_w,
              avg_w,
            };
          } else {
            const cnt = attempts.length;
            const min_w = cnt ? Math.min(...attempts) : d.min_w ?? 0;
            const max_w = cnt ? Math.max(...attempts) : d.max_w ?? 0;
            const avg_w = cnt
              ? Math.round((attempts.reduce((a, b) => a + b, 0) / cnt) * 10) /
                10
              : d.avg_w ?? 0;
            return {
              ...d,
              attempts,
              count: cnt,
              min_w,
              max_w,
              avg_w,
            };
          }
        });

        merged.sort((a, b) => a.date.localeCompare(b.date));
        if (alive) setRows(merged);
      } catch (e) {
        console.error(e);
        if (alive) setRows([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [patientId]);

  /* ===== 오늘 기준 데이터 ===== */
  const todayIso = new Date().toISOString().slice(0, 10);

  // 오늘 측정한 행
  const todayRow = useMemo(
    () => rows.find((x) => x.date === todayIso),
    [rows, todayIso]
  );

  const todayCount = todayRow?.attempts?.length ?? todayRow?.count ?? 0;
  const todayAvg =
    todayRow?.avg_w != null
      ? Math.round(todayRow.avg_w * 10) / 10
      : todayRow?.attempts
      ? Math.round(
          (todayRow.attempts.reduce((a, b) => a + b, 0) /
            todayRow.attempts.length) *
            10
        ) / 10
      : 0;
  const todayMax =
    todayRow?.max_w != null
      ? todayRow.max_w
      : todayRow?.attempts
      ? Math.max(...todayRow.attempts)
      : 0;

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => setToast(""), 2000);
  };

  /* ===== measuring 화면에서 돌아왔을 때 ===== */
  useEffect(() => {
    const s = location.state;
    if (!s?.measured) return;
    const newValue = Number(s.value);

    setRows((prev) => {
      const arr = [...prev];
      const idx = arr.findIndex((r) => r.date === todayIso);
      if (idx === -1) {
        arr.push({
          date: todayIso,
          attempts: [newValue],
          count: 1,
          min_w: newValue,
          max_w: newValue,
          avg_w: newValue,
        });
      } else {
        const r = { ...arr[idx] };
        r.attempts = [...(r.attempts ?? []), newValue];
        const c = r.attempts.length;
        r.count = c;
        r.min_w = Math.min(...r.attempts);
        r.max_w = Math.max(...r.attempts);
        r.avg_w =
          Math.round((r.attempts.reduce((a, b) => a + b, 0) / c) * 10) / 10;
        arr[idx] = r;
      }
      arr.sort((a, b) => a.date.localeCompare(b.date));
      return arr;
    });

    showToast(`${todayCount + 1}번 하셨습니다.`);

    // ✅ 돌아올 때도 쿼리 유지
    navigate(
      `/patient?patientId=${encodeURIComponent(s.patientId ?? patientId)}`,
      {
        replace: true,
      }
    );
  }, [location.state, todayCount, navigate, patientId, todayIso]);

  /* ===== 툴팁 데이터 ===== */
  const hoverData = useMemo(() => {
    if (!hover) return null;
    const row = rows[hover.index];
    if (!row) return null;

    const attempts = row.attempts ?? [];
    if (!attempts.length) return null;

    if (typeof attempts[0] === "object") {
      const dayMin = Math.min(...attempts.map((a) => a.min_w));
      const dayMax = Math.max(...attempts.map((a) => a.max_w));
      const dayAvg =
        Math.round(
          (attempts.reduce((s, a) => s + a.avg_w, 0) / attempts.length) * 10
        ) / 10;
      return {
        date: row.date,
        cumul: attempts.map((a, i) => ({
          n: i + 1,
          min: a.min_w,
          avg: a.avg_w,
          max: a.max_w,
        })),
        day: { min: dayMin, avg: dayAvg, max: dayMax },
      };
    }

    const cumul = cumulativeStats(attempts);
    const dayMin = Math.min(...attempts);
    const dayMax = Math.max(...attempts);
    const dayAvg =
      Math.round((attempts.reduce((a, b) => a + b, 0) / attempts.length) * 10) /
      10;
    return {
      date: row.date,
      cumul,
      day: { min: dayMin, avg: dayAvg, max: dayMax },
    };
  }, [hover, rows]);

  /* ===== 툴팁 위치 ===== */
  const tooltipPos = useMemo(() => {
    if (!hover) return null;
    const { x, y, width, height } = hover;

    const rawXPct = (x / width) * 100;
    const rawYPct = (y / height) * 100;

    const SAFE_LEFT = 6;
    const SAFE_RIGHT = 94;

    let align = "center";
    let xPct = rawXPct;
    if (rawXPct < SAFE_LEFT) {
      xPct = SAFE_LEFT;
      align = "left";
    } else if (rawXPct > SAFE_RIGHT) {
      xPct = SAFE_RIGHT;
      align = "right";
    }

    const showBelow = y < height * 0.45;

    return {
      style: {
        left: `${xPct}%`,
        top: showBelow
          ? `calc(${rawYPct}% + 12px)`
          : `calc(${rawYPct}% - 12px)`,
      },
      className: `pp-tooltip ${
        showBelow ? "is-bottom" : "is-top"
      } pp-align-${align}`,
    };
  }, [hover]);

  return (
    <div className="pp-canvas">
      <header className="pp-nav">
        <div className="pp-navTitle">네비게이션 바</div>
        <div className="pp-navRight">
          <button className="pp-navBtn">내 기록</button>
          <button className="pp-navBtn">설정</button>
          <button
            className="pp-navBtn is-primary"
            onClick={() => {
              window.location.href = "/";
            }}
          >
            로그아웃
          </button>
        </div>
      </header>

      <main className="pp-main">
        <aside className="pp-left">
          <div className="pp-methodBox">
            <h2 className="pp-methodTitle">측정방법 설명</h2>
            <ul className="pp-methodList">
              <li>손잡이를 꽉 쥐고 5초간 유지하세요.</li>
              <li>하루에 최대 5회까지 측정할 수 있어요.</li>
              <li>여러 번 하면 오른쪽 그래프에 기록돼요.</li>
            </ul>
            <p className="pp-methodNote">
              * 실제 안내 문구는 병원 / 학교 상황에 맞게 바꿔도 돼요.
            </p>
          </div>

          {/* 🔵 버튼 대신 요약 박스 넣은 부분 */}
          <div className="pp-summaryBox">
            <div className="pp-summaryTitle">오늘의 측정 요약</div>
            {!patientId ? (
              <div className="pp-summaryEmpty">
                환자를 선택하면 오늘 데이터가 보여요.
              </div>
            ) : (
              <div className="pp-summaryGrid">
                <div className="pp-summaryItem">
                  <div className="pp-summaryLabel">측정 횟수</div>
                  <div className="pp-summaryValue">
                    {todayCount ? `${todayCount}회` : "-"}
                  </div>
                </div>
                <div className="pp-summaryItem">
                  <div className="pp-summaryLabel">평균</div>
                  <div className="pp-summaryValue">
                    {todayCount ? `${todayAvg} kg` : "-"}
                  </div>
                </div>
                <div className="pp-summaryItem">
                  <div className="pp-summaryLabel">최고</div>
                  <div className="pp-summaryValue">
                    {todayCount ? `${todayMax} kg` : "-"}
                  </div>
                </div>
              </div>
            )}
            <div className="pp-summaryHint">하루에 5회까지 기록돼요.</div>
          </div>
        </aside>

        <section className="pp-right">
          {/* ❗쿼리가 없을 때 메시지 */}
          {!patientId ? (
            <div className="pp-card pp-graphCard">
              <div className="pp-cardHeader">환자 정보가 없습니다.</div>
              <div className="pp-cardBody">
                주소창에 다음처럼 입력해서 들어오세요. <br />
                <code>http://localhost:5173/patient?patientId=1</code> <br />
                <code>http://localhost:5173/patient?patientId=4</code> <br />
                이런 식으로 숫자를 바꾸면 다른 환자 데이터가 나옵니다.
              </div>
            </div>
          ) : (
            <>
              <div className="pp-card pp-graphCard">
                <div className="pp-cardHeader">
                  {/* 🔴 여기서 (환자 #x) 없앰 */}
                  <span>평균 악력 추이</span>
                </div>
                <div
                  className="pp-cardBody pp-graphBody"
                  style={{ position: "relative" }}
                >
                  {loading ? (
                    <div className="pp-empty">불러오는 중…</div>
                  ) : rows.length === 0 ? (
                    <div className="pp-empty">데이터가 없습니다.</div>
                  ) : (
                    <AvgLineChart
                      rows={rows}
                      height={160}
                      onHoverPoint={(p) => setHover(p)}
                      onLeave={() => setHover(null)}
                    />
                  )}

                  {hover && hoverData && tooltipPos && (
                    <div
                      className={tooltipPos.className}
                      style={tooltipPos.style}
                    >
                      <div className="pp-tipDate">
                        {toKDate(hoverData.date)}
                      </div>
                      <div className="pp-tipList">
                        {hoverData.cumul.map((c) => (
                          <div key={c.n} className="pp-tipRow">
                            <span className="pp-tipN">{c.n}회</span>
                            <span className="pp-tipVal">최소 {c.min}</span>
                            <span className="pp-tipVal">평균 {c.avg}</span>
                            <span className="pp-tipVal">최대 {c.max}</span>
                          </div>
                        ))}
                      </div>
                      <div className="pp-tipDivider" />
                      <div className="pp-tipRow pp-tipDay">
                        <span>하루 요약</span>
                        <span className="pp-tipVal">
                          최소 {hoverData.day.min}
                        </span>
                        <span className="pp-tipVal">
                          평균 {hoverData.day.avg}
                        </span>
                        <span className="pp-tipVal">
                          최대 {hoverData.day.max}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="pp-card pp-tableCard">
                <div className="pp-cardHeader">그래프 수치 저장 정보</div>
                <div className="pp-cardBody">
                  {loading ? (
                    <div className="pp-empty">불러오는 중…</div>
                  ) : (
                    <table className="pp-table">
                      <thead>
                        <tr>
                          <th>측정 날짜</th>
                          <th>횟수</th>
                          <th>최고</th>
                          <th>최저</th>
                          <th>평균</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.date}>
                            <td>{toKDate(r.date)}</td>
                            <td className="pp-mono">
                              {r.count ?? r.attempts?.length ?? 0}
                            </td>
                            <td className="pp-mono">{r.max_w}</td>
                            <td className="pp-mono">{r.min_w}</td>
                            <td className="pp-mono">
                              {Math.round((r.avg_w ?? 0) * 10) / 10}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {toast && <div className="pp-toast">{toast}</div>}
    </div>
  );
}

/* ========= 측정 중 화면 ========= */
export function PatientMeasuring() {
  const navigate = useNavigate();
  const location = useLocation();

  // 측정 페이지로 올 때도 ?patientId=... 이 붙어있게 했음
  const params = new URLSearchParams(location.search);
  const qsId = params.get("patientId");
  const patientId = location.state?.patientId ?? qsId ?? null;

  const attemptOrdinal = location.state?.attemptOrdinal ?? 1;

  useEffect(() => {
    let alive = true;
    (async () => {
      // 실제 측정 대기
      await new Promise((r) => setTimeout(r, 1500));
      const value = Math.round(26 + Math.random() * 12);
      if (!alive) return;

      // 다시 /patient 로 돌아갈 때도 파라미터 달아서!
      if (patientId) {
        navigate(`/patient?patientId=${encodeURIComponent(patientId)}`, {
          replace: true,
          state: { measured: true, value, patientId },
        });
      } else {
        navigate("/patient", {
          replace: true,
          state: { measured: true, value },
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigate, patientId]);

  return (
    <div className="pp-measure">
      <div className="pp-measureBox">
        <div className="pp-bigSpinner" aria-hidden />
        <div className="pp-dlgText">측정중입니다…</div>
        <div className="pp-dlgSub">이번 측정: {attemptOrdinal}회차</div>
      </div>
    </div>
  );
}
