# 🏡 SILVER TOWN DIGITAL TWIN
### 실버타운 디지털 트윈 운영 플랫폼

실버타운의 입주자, 객실, 시설, 건강 기록 및 돌봄 요청을 통합 관리하고, 실제 데이터와 연동된 3D 디지털 트윈 환경으로 운영 현황을 시각화하는 웹 플랫폼입니다.

**핵심 기능 구현 및 통합 테스트 완료**

![Java](https://img.shields.io/badge/Java-11-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-2.7.17-6DB33F?logo=springboot)
![MariaDB](https://img.shields.io/badge/MariaDB-Database-003545?logo=mariadb)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-TypeScript-3178C6?logo=typescript)
![Three.js](https://img.shields.io/badge/Three.js-3D_Visualization-black?logo=threedotjs)

---

## 📌 Project Overview

| 항목 | 내용 |
|---|---|
| 프로젝트명 | DigitalTwinCommunity |
| 프로젝트 유형 | 개인 프로젝트 |
| 개발 형태 | 웹 기반 디지털 트윈 운영 플랫폼 |
| 진행 상태 | 핵심 기능 구현 및 통합 테스트 완료 |

## ✨ Main Features

| 기능 | 주요 내용 |
|---|---|
| 통합 대시보드 | 실버타운 운영 현황 확인 |
| 입주자 관리 | 입주자 등록, 조회, 수정, 삭제 |
| 객실 관리 | 객실 정보 및 입주 현황 관리 |
| 건강 기록 관리 | 입주자별 건강 측정 기록 관리 |
| 돌봄 요청 관리 | 요청 등록 및 처리 상태 관리 |
| 시설 관리 | 시설 정보, 위치 및 운영 상태 관리 |
| 3D 디지털 트윈 | 객실과 시설 정보를 3D 공간으로 시각화 |

## 🏢 3D Digital Twin

Three.js를 활용해 실버타운 내부 공간을 3D로 구현하고, 서버에서 가져온 데이터를 시각화했습니다.

- 층별 공간 및 객실 배치
- 객실 입주 현황에 따른 시각적 표현
- 시설 위치와 운영 상태 표시
- 객실 및 시설 선택 시 상세 정보 확인
- 층별 필터 및 카메라 확대·축소·초기화
- 새로고침을 통한 최신 데이터 반영

## ⚙️ Technical Highlights

**Backend**
- Spring Boot와 Spring Data JPA 기반 REST API 구현
- Entity, Repository, Service, Controller 계층 분리
- 입주자와 객실 간 데이터 연관 관계 처리
- 객실 정원 초과 방지 및 트랜잭션 적용
- 돌봄 요청 처리 상태에 따른 완료 일시 관리

**Frontend**
- React와 TypeScript 기반 화면 구성
- Axios를 활용한 백엔드 API 연동
- 데이터 조회 및 등록·수정·삭제 기능 구현
- Three.js를 이용한 3D 공간 시각화

## 🛠️ Tech Stack

| 구분 | 기술 |
|---|---|
| Language | Java 11, TypeScript, JavaScript |
| Backend | Spring Boot 2.7.17, Spring Data JPA |
| Frontend | React, Vite, Axios |
| Database | MariaDB |
| 3D | Three.js |
| Build Tool | Gradle |
| IDE | Eclipse, Visual Studio Code |
| Version Control | Git, GitHub |

## 📂 Project Structure

```text
DigitalTwinCommunity/
├── src/
│   └── main/
│       ├── java/com/digitaltwin/community/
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
| 입주자 관리 | `/api/residents` |
| 객실 관리 | `/api/rooms` |
| 객실 입주 현황 | `/api/rooms/{id}/occupancy` |
| 시설 관리 | `/api/facility` |
| 건강 기록 관리 | `/api/health-records` |
| 돌봄 요청 관리 | `/api/careRequest` |

## 🚀 Run Project

**Backend**

```bash
gradlew.bat bootRun
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

> 실행 전 MariaDB 연결 정보와 Spring Boot 데이터베이스 설정이 필요합니다.

## ✅ Development & Testing

- 입주자와 객실 간 데이터 연동 확인
- 객실 정원 및 입주 상태 검증
- 건강 기록 등록·수정·삭제 확인
- 돌봄 요청 상태 변경 및 처리 확인
- 시설 데이터와 3D 공간 표시 연동 확인
- 프론트엔드 빌드 및 주요 기능 통합 테스트 완료

---

**DigitalTwinCommunity**  
실버타운의 주요 운영 데이터를 통합하고, 3D 시각화를 통해 공간과 운영 현황을 직관적으로 확인할 수 있도록 구현한 프로젝트입니다.
