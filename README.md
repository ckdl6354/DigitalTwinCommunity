# 🏡 SILVER TOWN DIGITAL TWIN
### 실버타운 디지털 트윈 운영 플랫폼

실버타운의 입주자, 객실, 시설, 건강 기록 및 돌봄 요청을 통합 관리하고, 실제 데이터와 연동된 3D 디지털 트윈 환경으로 운영 현황을 시각화하는 웹 플랫폼입니다.

![Java](https://img.shields.io/badge/Java-11-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-2.7.17-6DB33F?logo=springboot)
![Spring Security](https://img.shields.io/badge/Spring_Security-Authentication-6DB33F?logo=springsecurity)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react)
![Three.js](https://img.shields.io/badge/Three.js-3D-black?logo=threedotjs)
![MariaDB](https://img.shields.io/badge/MariaDB-Database-003545?logo=mariadb)

---

## 📌 Project Overview

| 항목 | 내용 |
|---|---|
| 프로젝트명 | DigitalTwinCommunity |
| 프로젝트 유형 | 개인 프로젝트 |
| 개발 환경 | Java 11 / Spring Boot 2.7.17 |
| 프론트엔드 | React / TypeScript |
| 데이터베이스 | MariaDB |
| 진행 상태 | 핵심 기능 구현 및 통합 테스트 완료 |

## ✨ Main Features

| 기능 | 주요 내용 |
|---|---|
| 관리자 인증 | 로그인, 로그아웃, 세션 유지 |
| 운영자 회원가입 | 초대 코드 기반 계정 등록 |
| 입주자 관리 | 입주자 등록, 조회, 수정, 삭제 |
| 객실 관리 | 객실 정보 및 입주 현황 관리 |
| 건강 기록 | 입주자별 건강 측정 기록 관리 |
| 돌봄 요청 | 요청 등록 및 처리 상태 관리 |
| 시설 관리 | 시설 정보, 위치 및 운영 상태 관리 |
| 통합 대시보드 | 주요 운영 현황 및 알림 확인 |
| 3D 디지털 트윈 | 객실과 시설 데이터를 3D 공간으로 시각화 |

## 🔐 Authentication & Security

- Spring Security 기반 세션 인증
- BCrypt를 이용한 비밀번호 암호화
- 초대 코드 기반 운영자 회원가입
- 로그인 상태 확인 및 로그아웃 처리
- CSRF 보호 적용
- 환경변수를 이용한 관리자 계정 및 초대 코드 관리

## 🏢 3D Digital Twin

Three.js를 활용해 실버타운 내부 공간을 픽셀 아트 스타일의 3D 환경으로 구현했습니다.

- 층별 객실 및 시설 배치
- 객실 입주 현황에 따른 시각적 표현
- 시설 운영 상태 표시
- 객실 및 시설 선택 시 상세 정보 확인
- 층별 필터와 카메라 확대·축소·초기화
- 서버 데이터 새로고침 및 화면 반영

## ⚙️ Technical Highlights

**Backend**
- Spring Boot 기반 REST API 구현
- Entity, Repository, Service, Controller 계층 분리
- Spring Data JPA를 활용한 데이터 처리
- 객실 정원 초과 방지 및 트랜잭션 적용
- Spring Security 세션 인증 및 BCrypt 암호화
- 관리자 및 운영자 계정 관리

**Frontend**
- React와 TypeScript 기반 화면 구성
- Axios를 활용한 백엔드 API 연동
- 로그인 상태 유지 및 인증 화면 전환
- CRUD 데이터 관리 및 화면 갱신
- Three.js 기반 3D 공간 시각화

## 🛠️ Tech Stack

| 구분 | 기술 |
|---|---|
| Language | Java 11, TypeScript, JavaScript |
| Backend | Spring Boot 2.7.17, Spring Security, Spring Data JPA |
| Frontend | React, Vite, Axios |
| Database | MariaDB |
| 3D Visualization | Three.js |
| Build Tool | Gradle |
| IDE | Eclipse, Visual Studio Code |
| Version Control | Git, GitHub |

## 📂 Project Structure

```text
DigitalTwinCommunity/
├── src/
│   └── main/
│       ├── java/com/digitaltwin/community/
│       │   ├── admin/
│       │   │   ├── controller/
│       │   │   ├── dto/
│       │   │   ├── entity/
│       │   │   ├── repository/
│       │   │   └── service/
│       │   ├── config/
│       │   ├── resident/
│       │   ├── room/
│       │   ├── facility/
│       │   ├── healthRecord/
│       │   └── careRequest/
│       └── resources/
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── pages/
│   │   └── types/
│   └── package.json
│
├── gradle/
├── build.gradle
├── settings.gradle
└── README.md
```

## 🔗 API Overview

| 기능 | API 경로 |
|---|---|
| 로그인 | `POST /api/auth/login` |
| 회원가입 | `POST /api/auth/signup` |
| 로그인 상태 확인 | `GET /api/auth/me` |
| 로그아웃 | `POST /api/auth/logout` |
| CSRF 토큰 | `GET /api/auth/csrf` |
| 입주자 관리 | `/api/residents` |
| 객실 관리 | `/api/rooms` |
| 객실 입주 현황 | `/api/rooms/{id}/occupancy` |
| 시설 관리 | `/api/facility` |
| 건강 기록 | `/api/health-records` |
| 돌봄 요청 | `/api/careRequest` |

## 🚀 Run Project

**Backend**

```powershell
.\gradlew.bat bootRun
```

**Frontend**

```powershell
cd frontend
npm install
npm run dev
```

**Environment Variables**

실행 전에 MariaDB 연결 정보와 아래 환경변수를 설정해야 합니다.

| 환경변수 | 용도 |
|---|---|
| `ADMIN_USERNAME` | 초기 관리자 아이디 |
| `ADMIN_PASSWORD` | 초기 관리자 비밀번호 |
| `ADMIN_SIGNUP_KEY` | 운영자 회원가입 초대 코드 |

> 실제 계정 정보와 비밀값은 소스 코드나 GitHub에 저장하지 않습니다.

## ✅ Development & Testing

- 관리자 로그인 및 로그아웃 확인
- 운영자 회원가입 및 비밀번호 암호화 확인
- 세션 유지 및 새로고침 테스트
- 입주자와 객실 데이터 연동 확인
- 객실 정원 및 입주 상태 검증
- 건강 기록 및 돌봄 요청 CRUD 확인
- 시설 데이터와 3D 공간 연동 확인
- 프론트엔드 빌드 및 주요 기능 통합 테스트

---

**DigitalTwinCommunity**

실버타운의 주요 운영 데이터를 통합하고, 3D 시각화를 통해 공간과 운영 현황을 직관적으로 확인할 수 있도록 구현한 개인 프로젝트입니다.
