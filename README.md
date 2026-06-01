# Hope_Grip

## 프로젝트 설명

Hope_Grip은 손 악력 측정 데이터를 수집하고 환자와 의료진이 재활 진행 상태를 확인할 수 있도록 만든 재활 관리 서비스입니다.
센서에서 측정한 값을 브리지 프로그램이 백엔드로 전달하면, 서버는 개별 측정 기록과 일자별 요약 데이터를 저장합니다.
환자와 의료진은 웹 화면에서 측정 추이, 측정 횟수, 최소/평균/최대값을 확인할 수 있습니다.

## 주요 기능

- 환자 회원가입 및 환자/의료진 로그인
- 의료진용 환자 목록 조회
- 환자별 악력 측정 데이터 저장
- 측정 세션별 최소값, 평균값, 최대값 기록
- 환자별 일자별 측정 요약 데이터 조회
- 환자 화면에서 오늘의 측정 요약 및 추이 확인
- 의료진 대시보드에서 환자별 측정 그래프와 표 확인
- Arduino 또는 시리얼 장치의 측정값을 Python 브리지로 백엔드에 전송

## 기술 스택

### Frontend

- React
- Vite
- React Router DOM
- JavaScript
- CSS

### Backend & Bridge

- Java 21
- Spring Boot 3.5.6
- Spring Web
- Spring Data JPA
- Spring Security
- MySQL
- Gradle
- Python
- pyserial
- requests

## 프로젝트 구조

```text
Hope_Grip/
├── README.md
├── FE/
│   ├── README.md
│   └── academic_conference/
│       ├── package.json
│       ├── vite.config.js
│       └── src/
│           ├── App.jsx
│           ├── main.jsx
│           └── pages/
│               ├── DoctorDashboard.jsx
│               └── PatientPage.jsx
├── BE/
│   ├── README.md
│   └── hopeGrip/
│       ├── build.gradle
│       ├── settings.gradle
│       └── src/
│           ├── main/
│           │   ├── java/com/example/hopegrip/
│           │   │   ├── Patient/
│           │   │   ├── doctor/
│           │   │   ├── login/
│           │   │   ├── measure/
│           │   │   └── config/
│           │   └── resources/
│           │       └── application.yml
│           └── test/
└── bridge/
    ├── README.md
    └── bridge.py
```
