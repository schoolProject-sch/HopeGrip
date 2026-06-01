// src/App.jsx
import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import "./App.css";
import DoctorDashboard from "./pages/DoctorDashboard.jsx";
import PatientPage, { PatientMeasuring } from "./pages/PatientPage.jsx";

const API_BASE = "/api"; // vite 프록시 사용 (→ http://localhost:8080 로 프록시)

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 첫 화면: 로그인/회원가입 카드 포함 */}
        <Route path="/" element={<LoginPage />} />
        {/* 소개 페이지 */}
        <Route path="/about" element={<AboutHopeGrip />} />
        {/* 역할별 다음 화면 */}
        <Route path="/doctor" element={<DoctorDashboard />} />
        <Route path="/patient" element={<PatientPage />} />
        <Route path="/patient/measuring" element={<PatientMeasuring />} />
        {/* 잘못된 경로 처리 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

/* ======================= 첫 화면 레이아웃 ======================= */
function LoginPage() {
  const navigate = useNavigate();
  return (
    <div className="hero">
      <Waves />
      {/* 왼쪽 영역 */}
      <section className="left">
        <div className="leftInner">
          <h1 className="title">HopeGrip</h1>
          <p className="subtitle">Begin Your Recovery with Hope</p>
          <button className="primary" onClick={() => navigate("/about")}>
            Read more
          </button>
        </div>
      </section>
      {/* 오른쪽 카드 */}
      <aside className="right">
        <Switcher />
      </aside>
    </div>
  );
}

/* ======================= 소개 페이지 ======================= */
function AboutHopeGrip() {
  const navigate = useNavigate();
  return (
    <div className="aboutPage">
      <div className="aboutBox">
        <p className="aboutTag">HopeGrip Story</p>
        <h1 className="aboutTitle">From Weakness to Strength</h1>
        <p className="aboutLead">
          손의 힘을 잃는 건 단순한 불편함이 아니라, 일상으로부터 조금씩 멀어지는
          경험일 수 있습니다. HopeGrip은 그 지점을 다시 되돌리는 재활 여정을
          돕기 위해 만들어졌어요.
        </p>
        <p className="aboutText">
          HopeGrip은 환자 한 사람 한 사람의 회복 데이터를 기록하고, 의료진이 그
          변화를 한눈에 볼 수 있게 도와주는 재활 플랫폼입니다.
        </p>

        <ul className="aboutList">
          <li>📈 실시간 악력 측정</li>
          <li>👩‍⚕️ 의료진용 대시보드</li>
          <li>😊 AI 기반 피드백(확장)</li>
          <li>🔔 목표 도달 알림</li>
        </ul>

        <div className="aboutActions one">
          <button className="primaryBtn" onClick={() => navigate("/")}>
            돌아가기
          </button>
        </div>
      </div>
    </div>
  );
}

/* ======================= 파도 배경 ======================= */
function Waves() {
  return (
    <div className="waves" aria-hidden>
      <svg
        className="wave wave1"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
      >
        <path d="M0,80 C200,120 400,40 600,80 C800,120 1000,40 1200,80 L1200,120 L0,120 Z" />
      </svg>
      <svg
        className="wave wave2"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
      >
        <path d="M0,70 C220,110 420,35 620,70 C820,105 1020,35 1200,70 L1200,120 L0,120 Z" />
      </svg>
      <svg
        className="wave wave3"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
      >
        <path d="M0,65 C240,100 440,30 640,65 C840,100 1040,30 1200,65 L1200,120 L0,120 Z" />
      </svg>
    </div>
  );
}

/* ======================= 로그인/회원가입 스위처 ======================= */
function Switcher() {
  const [mode, setMode] = useState("login");
  return mode === "login" ? (
    <LoginCard onSignUp={() => setMode("signup")} />
  ) : (
    <SignUpCard onBack={() => setMode("login")} />
  );
}

/* ======================= 로그인 카드 ======================= */
function LoginCard({ onSignUp }) {
  const navigate = useNavigate();
  const [role, setRole] = useState("진찰자"); // 진찰자 | 환자
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);

    const isDoctor = role === "진찰자";
    const url = isDoctor
      ? `${API_BASE}/login/doctor`
      : `${API_BASE}/login/patient`;

    try {
      // 👇 백엔드가 Postman에서 form-data로 받으니까 우리도 form-data로 보낸다
      const fd = new FormData();
      if (isDoctor) {
        fd.append("doctorSettingId", id);
      } else {
        fd.append("settingId", id);
      }
      fd.append("password", pw);

      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        body: fd,
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(txt || "로그인 실패");
      }

      // ✅ 여기서 백엔드가 준 JSON 파싱
      // 예) { "patientId": 2, "message": "로그인 성공" }
      const data = await res.json();

      localStorage.setItem("role", role);

      if (isDoctor) {
        // 진찰자는 별도 페이지
        navigate("/doctor", { replace: true });
      } else {
        // 🔥 환자는 백이 준 patientId를 파라미터에 실어서 보낸다
        const patientId = data?.patientId;
        if (!patientId) {
          // 혹시라도 백엔드가 patientId 안 줬을 때 대비
          // 그냥 /patient 로만 보내도 되지만, 너는 무조건 필요하니까 에러로 표시
          alert("로그인은 성공했는데 patientId를 못 받았어요.");
          navigate("/patient", { replace: true });
          return;
        }

        // 세션에도 저장해두면 measuring 화면 등에서 또 쓸 수 있음
        sessionStorage.setItem("patientId", patientId);

        // ✅ 최종 이동: /patient?patientId=2
        navigate(`/patient?patientId=${encodeURIComponent(patientId)}`, {
          replace: true,
        });
      }
    } catch (e2) {
      setErr(e2.message || "로그인 실패");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="loginCard" onSubmit={handleLogin}>
      <header className="loginHeader">
        <h2>Hello Again!</h2>
        <p>Welcome Back</p>
      </header>

      <label className="field">
        <select
          className="select"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="진찰자">진찰자</option>
          <option value="환자">환자</option>
        </select>
      </label>

      <label className="field">
        <input
          className="input"
          placeholder="ID"
          value={id}
          onChange={(e) => setId(e.target.value)}
          required
        />
      </label>

      <label className="field">
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          required
        />
      </label>

      {err && (
        <div className="hint" style={{ color: "#e53935" }}>
          {err}
        </div>
      )}

      <div className="actions loginActions">
        <button type="submit" className="primaryBtn btnFull" disabled={loading}>
          {loading ? "로그인 중…" : "로그인"}
        </button>
      </div>

      <div className="hint">
        아직 회원이 아니신가요?{" "}
        <button type="button" className="linkBtn" onClick={onSignUp}>
          회원가입
        </button>
      </div>
    </form>
  );
}

/* ======================= 회원가입 카드 (환자 전용) ======================= */
function SignUpCard({ onBack }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [phone2, setPhone2] = useState("");
  const [phone3, setPhone3] = useState("");
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const birth = `${birthYear}${String(birthMonth).padStart(2, "0")}${String(
        birthDay
      ).padStart(2, "0")}`;
      const phoneNumber = `010-${phone2}-${phone3}`;

      const fd = new FormData();
      fd.append("patientName", name || "");
      fd.append("gender", gender || "");
      fd.append("birth", birth || "");
      fd.append("phoneNumber", phoneNumber || "");
      fd.append("settingId", username || "");
      fd.append("password", password || "");

      console.log("개인정보동의여부:", agree);

      const res = await fetch(`${API_BASE}/join`, {
        method: "POST",
        body: fd,
        credentials: "include",
      });

      const txt = await res.text().catch(() => "");
      if (!res.ok) throw new Error(txt || "회원가입 실패");
      alert(txt || "회원가입 완료");
      onBack();
    } catch (e2) {
      setErr(e2.message || "회원가입 실패");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="signupCard" onSubmit={handleSubmit}>
      <header className="signupHeader">
        <h2>환자 회원가입</h2>
      </header>

      <div className="row">
        <label className="label">아이디</label>
        <div className="grow">
          <input
            className="input"
            placeholder="아이디를 입력하세요"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="row">
        <label className="label">비밀번호</label>
        <div className="grow">
          <input
            className="input"
            type="password"
            placeholder="비밀번호를 입력하세요"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="pwdHint">특수 문자 포함 최소 8자 ~ 최대 20자</div>
        </div>
      </div>

      <div className="row">
        <label className="label">이름</label>
        <div className="grow">
          <input
            className="input"
            placeholder="이름을 입력하세요"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="row">
        <label className="label">성별</label>
        <div className="grow">
          <select
            className="select"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            required
          >
            <option value="">선택</option>
            <option value="남">남성</option>
            <option value="여">여성</option>
          </select>
        </div>
      </div>

      <div className="row">
        <label className="label">생년월일</label>
        <div className="grow birthRow">
          <select
            className="select"
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            required
          >
            <option value="">연도</option>
            {Array.from({ length: 90 }, (_, i) => 2025 - i).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={birthMonth}
            onChange={(e) => setBirthMonth(e.target.value)}
            required
          >
            <option value="">월</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, "0")}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={birthDay}
            onChange={(e) => setBirthDay(e.target.value)}
            required
          >
            <option value="">일</option>
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {String(d).padStart(2, "0")}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="row">
        <label className="label">전화번호</label>
        <div className="grow phoneRow">
          <div className="boxFixed">010</div>
          <span className="dash">-</span>
          <input
            className="input phone"
            maxLength={4}
            inputMode="numeric"
            value={phone2}
            onChange={(e) => setPhone2(e.target.value)}
            required
          />
          <span className="dash">-</span>
          <input
            className="input phone"
            maxLength={4}
            inputMode="numeric"
            value={phone3}
            onChange={(e) => setPhone3(e.target.value)}
            required
          />
        </div>
      </div>

      {/* ✅ 여기부터 개인정보동의 박스 */}
      <div className="agreeBox">
        <div className="agreeTitle">개인정보 수집·이용 동의</div>
        <div className="agreeContent">
          1. 수집항목: 아이디, 이름, 성별, 생년월일, 전화번호 <br />
          2. 수집목적: HopeGrip 서비스 제공 및 본인 확인 <br />
          3. 보유기간: 서비스 이용 종료 시까지 또는 관련 법령에 따른 보존기간{" "}
          <br />
          4. 위 정보는 회원관리 및 악력 측정 데이터 연동을 위해 사용됩니다.
        </div>
        <label className="agreeCheck">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
          />{" "}
          위 내용을 확인했습니다.
        </label>
        {/* 형식상 하는 거니까 required 안 걸었어 */}
      </div>

      {err && (
        <div className="hint" style={{ color: "#e53935" }}>
          {err}
        </div>
      )}

      <div className="actions">
        <button type="button" className="ghostBtn" onClick={onBack}>
          뒤로가기
        </button>
        <button type="submit" className="primaryBtn" disabled={loading}>
          {loading ? "가입 중..." : "가입하기"}
        </button>
      </div>
    </form>
  );
}
