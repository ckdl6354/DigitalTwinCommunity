# 🏡 DigitalTwinCommunity

### Smart Silver Town Digital Twin Platform

**3D 디지털 트윈 기반 스마트 실버타운 운영 플랫폼**

입주민, 객실, 시설, 건강 기록 및 돌봄 서비스를 통합 관리하고, Three.js를 활용해 실버타운의 공간과 운영 현황을 3D로 시각화하는 개인 프로젝트입니다.

---

## 📌 Project Overview

| 항목 | 내용 |
|---|---|
| 프로젝트명 | DigitalTwinCommunity |
| 프로젝트 유형 | 개인 프로젝트 |
| 개발 분야 | Backend / Full Stack |
| 개발 기간 | 2026 |
| 개발 상태 | 핵심 기능 구현 및 통합 테스트 완료 |

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Language | Java 11 |
| Backend | Spring Boot 2.7.17 |
| ORM | Spring Data JPA |
| Database | MariaDB |
| Frontend | React, TypeScript |
| Build Tool | Gradle, Vite |
| 3D Visualization | Three.js |
| HTTP Client | Axios |
| Version Control | Git, GitHub |
| IDE | Eclipse, VS Code |

## ✨ Main Features

### 1. Resident Management
- 입주민 등록, 조회, 수정, 삭제
- 객실 배정 및 입주 정보 관리
- 입주민별 데이터 연동

### 2. Room Management
- 객실 등록, 조회, 수정 및 삭제
- 객실별 정원 및 입주 현황 관리
- 객실 정원 초과 방지
- 객실 운영 상태 관리

### 3. Health Record Management
- 입주민별 건강 기록 등록 및 조회
- 건강 기록 수정 및 삭제
- Resident ID 기반 데이터 연결

### 4. Care Request Management
- 입주민별 돌봄 요청 등록
- 요청 상태 변경 및 취소
- 처리 완료 및 삭제 관리

### 5. Facility Management
- 시설 등록, 조회, 수정 및 삭제
- 시설 유형 및 층별 관리
- 운영 상태 관리

### 6. 3D Digital Twin
- Three.js 기반 픽셀 아트 실버타운 구현
- 5개 층별 객실 및 시설 시각화
- 객실 운영 상태별 색상 구분
- 3D 객체 선택 및 상세 정보 조회
- 카메라 회전, 확대 및 축소
- 입주 인원 기반 가상 캐릭터 표현
- 데이터 새로고침을 통한 3D 화면 갱신

※ 캐릭터는 시각화 목적의 가상 시뮬레이션이며 실제 입주민 위치 추적 기능은 포함하지 않습니다.

---

## 🏗️ System Architecture

```text
          USER
           │
           ▼
    React + TypeScript
           │
        Axios
           │
           ▼
        REST API
           │
           ▼
      Spring Boot
           │
    ┌──────┴──────┐
    │             │
Controller      Service
                  │
                  ▼
              Repository
                  │
                  ▼
               MariaDB

    React + Three.js
           │
           ▼
     3D Digital Twin
```

## 🗄️ Database Design

| Entity | 주요 데이터 |
|---|---|
| Resident | 입주민 정보, 객실 배정 |
| Room | 객실 번호, 층수, 정원, 좌표 |
| Facility | 시설명, 시설 유형, 층수, 좌표 |
| HealthRecord | 측정 유형, 측정값, 기록 일시 |
| CareRequest | 요청 유형, 우선순위, 처리 상태 |

### 주요 데이터 관리
- 입주민과 객실 간 배정 관계 관리
- 객실 정원 검증
- 입주민별 건강 기록 및 돌봄 요청 연결
- 객실 및 시설 3D 좌표 데이터 관리

## 🔌 API Overview

| 기능 | 주요 Endpoint |
|---|---|
| Resident | `/api/residents` |
| Room | `/api/rooms` |
| Room Occupancy | `/api/rooms/{id}/occupancy` |
| Facility | `/api/facility` |
| Health Record | `/api/health-records` |
| Care Request | `/api/careRequest` |

## 📂 Project Structure

```text
DigitalTwinCommunity
│
├── src
│   └── main
│       ├── java/com/digitaltwin/community
│       │   ├── resident
│       │   ├── room
│       │   ├── facility
│       │   ├── health
│       │   └── careRequest
│       │
│       └── resources
│
├── frontend
│   └── src
│       ├── api
│       ├── components
│       ├── pages
│       └── types
│
├── build.gradle
├── settings.gradle
└── README.md
```

## 🚀 Getting Started

### Backend
1. MariaDB 데이터베이스 생성 및 연결 설정
2. 로컬 DB 설정 파일에 접속 정보 입력
3. Eclipse에서 Spring Boot 메인 애플리케이션 실행

### Frontend

```bash
cd frontend
npm install
npm run dev
```

개발 환경에 필요한 DB 접속 정보와 로컬 설정 파일은 GitHub에 포함하지 않습니다.

## 🔧 Troubleshooting

| 문제 | 해결 및 개선 |
|---|---|
| Hibernate 프록시 JSON 직렬화 오류 | DTO 응답 구조 개선 |
| 객실 정원 초과 | Service 계층 검증 및 트랜잭션 적용 |
| 객실 데이터와 입주 인원 불일치 | 객실 배정 및 입주 현황 연동 개선 |
| 3D 객체 좌표 문제 | DB 좌표 확인 및 배치 조정 |
| 3D 렌더링 부하 | Geometry 및 Material 재사용, 객체 병합 |

## 📈 Project Status

- [x] Spring Boot 백엔드 환경 구성
- [x] MariaDB 데이터베이스 연동
- [x] 주요 Entity 및 Repository 구현
- [x] Service / ServiceImpl 구현
- [x] Resident 및 Room 관리
- [x] Health Record 관리
- [x] Care Request 관리
- [x] Facility 관리
- [x] React 프론트엔드 구현
- [x] Three.js 3D 디지털 트윈 구현
- [x] 주요 기능 통합 테스트

## 📝 Retrospective

이번 프로젝트를 통해 Java와 Spring Boot 기반의 백엔드 개발부터 데이터베이스 연동, REST API 구현 및 React 프론트엔드 개발까지 전체적인 서비스 구현 과정을 경험했습니다.

특히 객실 정원 검증과 입주민 데이터 연동 등 비즈니스 로직을 구현하고, Three.js를 활용해 실제 데이터 기반의 3D 디지털 트윈 화면으로 확장하면서 데이터 처리와 시각화의 연결 과정을 학습했습니다.

기능을 단계적으로 구현하고 직접 테스트하며 문제를 분석하고 개선하는 경험을 쌓았습니다.

---

**DigitalTwinCommunity**  
Smart Silver Town · Digital Twin · Care Service

Personal Project | 2026
