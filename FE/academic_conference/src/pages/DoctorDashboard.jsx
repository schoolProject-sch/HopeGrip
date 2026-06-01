// src/pages/DoctorDashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import "./DoctorDashboard.css";

const BASE = "/api";

/* ---------- 공용 유틸 ---------- */
function toIsoDateOnly(s) {
  if (!s) return "";
  const t = String(s);
  if (t.length >= 10) return t.slice(0, 10);
  return t;
}
function toKDate(iso) {
  try {
    const [y, m, d] = iso.split("-");
    return `${y}.${m}.${d}`;
  } catch {
    return iso;
  }
}
function formatBirth(birth) {
  if (!birth) return "-";
  const s = String(birth).padStart(8, "0"); // 20220520
  return `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}`;
}

/* ---------- API ---------- */
// 1) 환자 목록: GET /api/show-patient
async function apiPatients() {
  const res = await fetch(`/api/show-patient`, { credentials: "include" });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    console.error("[apiPatients] 실패", res.status, txt);
    throw new Error("환자 목록 불러오기 실패");
  }
  return res.json();
}

// 2) 일자별 요약: GET /api/measurement/daily/all?patientId=...
async function apiDailyAll(patientId) {
  const url = `${BASE}/measurement/daily/all?patientId=${encodeURIComponent(
    patientId
  )}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("daily 불러오기 실패");
  const arr = await res.json();
  return (Array.isArray(arr) ? arr : []).map((r) => {
    const date = toIsoDateOnly(
      r.measurementDate ?? r.measureDate ?? r.date ?? r.day
    );
    const count = r.measureCount ?? r.count ?? r.cnt ?? 0;
    const min_w = r.min_w ?? r.min ?? r.minW ?? 0;
    const max_w = r.max_w ?? r.max ?? r.maxW ?? 0;
    const avg_w = r.avg_w ?? r.avg ?? r.avgW ?? 0;
    return { date, count, min_w, max_w, avg_w };
  });
}

// 3) 개별 측정 전부: GET /api/measurement/instant/all?patientId=...
async function apiInstantAll(patientId) {
  const url = `${BASE}/measurement/instant/all?patientId=${encodeURIComponent(
    patientId
  )}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("instant 불러오기 실패");
  const arr = await res.json();

  // 여러 건 다 담기
  return (Array.isArray(arr) ? arr : []).map((r, idx) => {
    const date = toIsoDateOnly(
      r.measurement_date ??
        r.measurementDate ??
        r.measureDate ??
        r.createdAt ??
        r.date
    );

    return {
      id: r.mi_id ?? r.id ?? idx,
      date,
      min_w: Number(r.min_w ?? r.minW ?? 0),
      avg_w: Number(r.avg_w ?? r.avgW ?? r.w ?? r.value ?? r.weight ?? 0),
      max_w: Number(r.max_w ?? r.maxW ?? 0),
    };
  });
}

/* ---------- 즉시값 → 날짜별 배열 ---------- */
function instantMapByDate(instants) {
  const map = new Map();

  for (const it of instants) {
    if (!it.date) continue;
    if (!map.has(it.date)) map.set(it.date, []);
    map.get(it.date).push(it); // 숫자 말고 객체 그대로!
  }

  // 같은 날짜에 여러 건 있으면 mi_id 순서대로
  for (const [date, list] of map.entries()) {
    list.sort((a, b) => {
      const aId = a.id ?? 0;
      const bId = b.id ?? 0;
      return aId - bId;
    });
  }

  return map;
}

/* ---------- 차트 ---------- */
function AvgLineChart({ rows, height = 160, onHover, onLeave }) {
  const width = 560,
    pad = 22;
  const innerW = width - pad * 2,
    innerH = height - pad * 2;
  const xs = rows.map((_, i) => i);
  const ys = rows.map((r) => r.avg_w);
  const xScale = (i) =>
    (xs.length <= 1 ? innerW / 2 : (i / (xs.length - 1)) * innerW) + pad;

  const minY = Math.min(...ys, 0),
    maxY = Math.max(...ys, 1);
  const yScale = (v) => pad + (1 - (v - minY) / (maxY - minY || 1)) * innerH;

  const pathD = useMemo(
    () =>
      rows.length
        ? rows
            .map(
              (r, i) => `${i === 0 ? "M" : "L"}${xScale(i)},${yScale(r.avg_w)}`
            )
            .join(" ")
        : "",
    [rows] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart">
      <line
        x1={pad}
        y1={height - pad}
        x2={width - pad}
        y2={height - pad}
        className="axis"
      />
      <line x1={pad} y1={pad} x2={pad} y2={height - pad} className="axis" />
      {rows.map((r, i) => (
        <text
          key={i}
          x={xScale(i)}
          y={height - pad + 14}
          textAnchor="middle"
          className="tick"
        >
          {r.date.slice(5)}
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
              className="grid"
            />
            <text x={pad - 10} y={y + 3} textAnchor="end" className="tick">
              {Math.round(v)}
            </text>
          </g>
        );
      })}
      <path d={pathD} className="line" fill="none" />
      {rows.map((r, i) => {
        const cx = xScale(i),
          cy = yScale(r.avg_w);
        const t = Math.max(0, Math.min(1, (cx - pad) / innerW));
        const place = t < 0.25 ? "left" : t > 0.75 ? "right" : "center";
        return (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={3.5}
            className="dot"
            onMouseEnter={() =>
              onHover?.({ index: i, x: cx, y: cy, width, height, place })
            }
            onMouseLeave={() => onLeave?.()}
          />
        );
      })}
    </svg>
  );
}

/* ---------- 메인 ---------- */
export default function DoctorDashboard() {
  const handleLogout = async () => {
    window.location.href = "/"; // 👈 로그인 화면 / 첫 화면 주소로
  };
  // 좌측: 환자 목록/상세
  const [patients, setPatients] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [selected, setSelected] = useState(null);
  const patientId = selected?.patientId ?? null;

  // 우측: 데이터
  const [daily, setDaily] = useState([]);
  const [instant, setInstant] = useState([]);
  const [loadingStats, setLoadingStats] = useState(false);

  // 툴팁 상태
  const [hover, setHover] = useState(null);
  const byDate = useMemo(() => instantMapByDate(instant), [instant]);

  // 환자 목록 로드
  useEffect(() => {
    (async () => {
      setListLoading(true);
      setListError("");
      try {
        const rows = await apiPatients();
        setPatients(rows);
      } catch (e) {
        setListError("환자 목록을 불러오지 못했습니다.");
      } finally {
        setListLoading(false);
      }
    })();
  }, []);

  // 환자 선택 시 그래프/표 데이터 로드
  useEffect(() => {
    if (!patientId) return;
    (async () => {
      setLoadingStats(true);
      try {
        const [dRows, iRows] = await Promise.all([
          apiDailyAll(patientId),
          apiInstantAll(patientId),
        ]);
        dRows.sort((a, b) => a.date.localeCompare(b.date));
        setDaily(dRows);
        setInstant(iRows);
      } finally {
        setLoadingStats(false);
      }
    })();
  }, [patientId]);

  // ✅ (1) 툴팁에 들어갈 실제 데이터 만들기 → PatientPage랑 구조 맞춤
  const tooltipData = useMemo(() => {
    if (!hover || !daily.length) return null;

    const row = daily[hover.index];
    if (!row) return null;

    const date = row.date;
    const attempts = byDate.get(date) ?? [];

    // instant 데이터가 실제로 있는 날이면 → 그거 그대로
    if (attempts.length) {
      const dayMin = Math.min(...attempts.map((a) => a.min_w));
      const dayMax = Math.max(...attempts.map((a) => a.max_w));
      const dayAvg =
        Math.round(
          (attempts.reduce((sum, a) => sum + a.avg_w, 0) / attempts.length) * 10
        ) / 10;

      return {
        date,
        cumul: attempts.map((a, idx) => ({
          n: idx + 1,
          min: a.min_w,
          avg: a.avg_w,
          max: a.max_w,
        })),
        day: { min: dayMin, avg: dayAvg, max: dayMax },
      };
    }

    // instant가 아예 없을 때는 daily로 임시로 복원
    const c = row.count ?? 0;
    const base = [];
    if (c >= 1) base.push(row.min_w ?? row.avg_w ?? 0);
    if (c >= 2) base.push(row.avg_w ?? row.min_w ?? 0);
    if (c >= 3) base.push(row.max_w ?? row.avg_w ?? 0);
    while (base.length < c) base.push(row.avg_w ?? 0);

    const dayMin = base.length ? Math.min(...base) : row.min_w ?? 0;
    const dayMax = base.length ? Math.max(...base) : row.max_w ?? 0;
    const dayAvg = base.length
      ? Math.round((base.reduce((a, b) => a + b, 0) / base.length) * 10) / 10
      : row.avg_w ?? 0;

    return {
      date,
      cumul: base.map((v, idx) => ({
        n: idx + 1,
        min: v,
        avg: v,
        max: v,
      })),
      day: { min: dayMin, avg: dayAvg, max: dayMax },
    };
  }, [hover, daily, byDate]);

  // ✅ (2) 툴팁 위치 계산 → PatientPage랑 같은 로직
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
    <div className="dd-canvas">
      <header className="dd-nav">
        <div className="dd-brand">GoHealth • 진찰자</div>
        <nav className="dd-navRight">
          <button className="dd-ghost">대시보드</button>
          <button className="dd-ghost">환자 관리</button>
          <button className="dd-primary dd-small" onClick={handleLogout}>
            로그아웃
          </button>
        </nav>
      </header>

      <main className="dd-main">
        {/* 왼쪽: 환자 */}
        <aside className="dd-left">
          <h2 className="dd-h2">환자</h2>
          <div className="dd-panel dd-leftPanel">
            <div className="dd-panelHeader">
              <span>{selected ? "환자 정보" : "환자 목록"}</span>
            </div>

            {!selected && (
              <div className="dd-list">
                {listLoading && <div className="dd-empty">불러오는 중…</div>}
                {listError && (
                  <div className="dd-empty dd-error">{listError}</div>
                )}
                {!listLoading &&
                  !listError &&
                  patients.map((p) => (
                    <button
                      key={p.patientId}
                      className="dd-listItem"
                      onClick={() => setSelected(p)}
                    >
                      <div className="dd-avatar" aria-hidden />
                      <div className="dd-meta">
                        <div className="dd-name">{p.patientName ?? "-"}</div>
                        <div className="dd-sub">ID: {p.patientId}</div>
                      </div>
                    </button>
                  ))}
              </div>
            )}

            {selected && (
              <div className="dd-detail">
                <div className="dd-row">
                  <span className="dd-label">이름</span>
                  <span className="dd-value">
                    {selected.patientName ?? "-"}
                  </span>
                </div>
                <div className="dd-row">
                  <span className="dd-label">patientId</span>
                  <span className="dd-value dd-mono">{selected.patientId}</span>
                </div>
                {selected.gender && (
                  <div className="dd-row">
                    <span className="dd-label">성별</span>
                    <span className="dd-value">{selected.gender}</span>
                  </div>
                )}
                {selected.birth && (
                  <div className="dd-row">
                    <span className="dd-label">생년월일</span>
                    <span className="dd-value">
                      {selected.birthText ?? formatBirth(selected.birth)}
                    </span>
                  </div>
                )}
                <div className="dd-row">
                  <button
                    className="dd-ghost"
                    onClick={() => setSelected(null)}
                  >
                    ← 목록으로
                  </button>
                  <span />
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* 오른쪽: 그래프 + 표 */}
        <section className="dd-right">
          <div className="dd-panel dd-graph">
            <div className="dd-panelHeader">
              <span>평균 악력 추이</span>
              <span className="dd-subtle">(avg_w, 일자별)</span>
            </div>
            <div
              className="dd-panelBody dd-fill dd-graphBody"
              style={{ position: "relative", overflow: "visible" }}
            >
              {!patientId && (
                <div className="dd-empty">좌측에서 환자를 선택하세요.</div>
              )}
              {patientId && loadingStats && (
                <div className="dd-empty">차트를 불러오는 중…</div>
              )}
              {patientId && !loadingStats && daily.length === 0 && (
                <div className="dd-empty">데이터가 없습니다.</div>
              )}
              {patientId && !loadingStats && daily.length > 0 && (
                <>
                  <AvgLineChart
                    rows={daily}
                    height={160}
                    onHover={setHover}
                    onLeave={() => setHover(null)}
                  />

                  {/* ✅ 환자 페이지랑 완전 같은 모양/동작 */}
                  {hover && tooltipData && tooltipPos && (
                    <div
                      className={tooltipPos.className}
                      style={tooltipPos.style}
                    >
                      <div className="pp-tipDate">
                        {toKDate(tooltipData.date)}
                      </div>
                      <div className="pp-tipList">
                        {tooltipData.cumul.map((c) => (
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
                          최소 {tooltipData.day.min}
                        </span>
                        <span className="pp-tipVal">
                          평균 {tooltipData.day.avg}
                        </span>
                        <span className="pp-tipVal">
                          최대 {tooltipData.day.max}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="dd-panel">
            <div className="dd-panelHeader">
              <span>그래프 수치 저장 정보</span>
              <span className="dd-subtle">(일자별 요약)</span>
            </div>
            <div className="dd-panelBody dd-fill">
              {!patientId && (
                <div className="dd-empty">좌측에서 환자를 선택하세요.</div>
              )}
              {patientId && loadingStats && (
                <div className="dd-empty">불러오는 중…</div>
              )}
              {patientId && !loadingStats && (
                <table className="dd-table">
                  <thead>
                    <tr>
                      <th>측정 날짜</th>
                      <th>측정 횟수</th>
                      <th>최고 악력 (max_w)</th>
                      <th>최저 악력 (min_w)</th>
                      <th>평균 악력 (avg_w)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {daily.map((r) => (
                      <tr key={r.date}>
                        <td>{toKDate(r.date)}</td>
                        <td className="dd-mono">{r.count}</td>
                        <td className="dd-mono">{r.max_w}</td>
                        <td className="dd-mono">{r.min_w}</td>
                        <td className="dd-mono">
                          {Math.round((r.avg_w ?? 0) * 10) / 10}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
