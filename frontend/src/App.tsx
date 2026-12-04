import { useEffect, useState } from "react";
import "./App.css";
import ResidentPage from "./pages/ResidentPage";
import RoomPage from "./pages/RoomPage";
import FacilityPage from "./pages/FacilityPage";
import HealthPage from "./pages/HealthPage";
import CarePage from "./pages/CarePage";
import Sidebar, { navItems } from "./components/Sidebar";
import type { MenuId } from "./components/Sidebar";
import Header from "./components/Header";
import { getResidents } from "./api/residentApi";
import type { Resident } from "./types/resident";
import { getRooms, getRoomOccupancy } from "./api/roomApi";
import type { RoomWithOccupancy } from "./api/roomApi";
import { getFacilities } from "./api/facilityApi";
import type { Facility } from "./api/facilityApi";
import { getCareRequests } from "./api/careRequestApi";
import type { CareRequest as CareRequestApiData } from "./api/careRequestApi";
import { lazy, Suspense } from "react";
import LoginPage from "./pages/LoginPage";
import {initializeCsrf,getCurrentAdmin,logoutAdmin} from "./api/authApi";
import { getApiErrorMessage } from "./api/axiosInstance";
import SignupPage from "./pages/SignupPage";


const DigitalTwinPage = lazy(() => import("./pages/DigitalTwinPage"));


type DashboardAppProps = {
  username: string;
  onLogout: () => void;
};

function DashboardApp({
  username,
  onLogout,
}: DashboardAppProps) {
  const [activeMenu, setActiveMenu] = useState<MenuId>("dashboard");
  // 실제 DB 데이터
  const [residents, setResidents] = useState<Resident[]>([]);
  const [rooms, setRooms] = useState<RoomWithOccupancy[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [careRequests, setCareRequests] = useState<CareRequestApiData[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");


  // 대시보드 데이터 조회
  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      setDashboardLoading(true);

      const errors: string[] = [];

      try {
        const [
          residentResult,
          roomResult,
          facilityResult,
          careRequestResult,
        ] = await Promise.allSettled([
          getResidents(),
          getRooms(),
          getFacilities(),
          getCareRequests(),
        ]);

        if (!isMounted) return;

        // 입주민 조회
        if (residentResult.status === "fulfilled") {
          setResidents(residentResult.value);
        } else {
          console.error("대시보드 입주민 조회 실패:", residentResult.reason);
          errors.push("입주민");
        }

        // 객실 조회 및 실제 입주 인원 조회
        if (roomResult.status === "fulfilled") {
          const roomsWithOccupancy = await Promise.all(
            roomResult.value.map(async (room) => {
              try {
                const occupied = await getRoomOccupancy(room.id);
                return { ...room, occupied };
              } catch (error) {
                console.error(
                  `${room.roomNumber} 객실 인원 조회 실패:`,
                  error
                );
                return { ...room, occupied: 0 };
              }
            })
          );

          if (isMounted) {
            setRooms(roomsWithOccupancy);
          }
        } else {
          console.error("대시보드 객실 조회 실패:", roomResult.reason);
          errors.push("객실");
        }

        // 시설 조회
        if (facilityResult.status === "fulfilled") {
          setFacilities(facilityResult.value);
        } else {
          console.error("대시보드 시설 조회 실패:", facilityResult.reason);
          errors.push("시설");
        }

        // 돌봄 요청 조회
        if (careRequestResult.status === "fulfilled") {
          setCareRequests(careRequestResult.value);
        } else {
          console.error(
            "대시보드 돌봄 요청 조회 실패:",
            careRequestResult.reason
          );
          errors.push("돌봄 요청");
        }

        if (isMounted) {
          setDashboardError(
            errors.length > 0
              ? `${errors.join(", ")} 데이터를 불러오지 못했습니다.`
              : ""
          );
        }
      } finally {
        if (isMounted) {
          setDashboardLoading(false);
        }
      }
    };

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  const totalCapacity = rooms.reduce(
    (sum, room) => sum + room.capacity,
    0
  );

  const totalOccupied = rooms.reduce(
    (sum, room) => sum + room.occupied,
    0
  );
  const occupancyRate = totalCapacity > 0 ? (totalOccupied / totalCapacity) * 100 : 0;

  const normalFacilityCount = facilities.filter(
    (facility) => facility.status === "정상 운영"
  ).length;

  const pendingCareRequestCount = careRequests.filter(
    (request) => ["PENDING", "IN_PROGRESS"].includes(request.status)
  ).length;

  const stats = [
    {
      label: "전체 입주민",
      value: String(residents.length),
      unit: "명",
      note: "등록된 입주민 인원",
      icon: "♙",
      color: "green",
    },
    {
      label: "객실 사용률",
      value: occupancyRate.toFixed(1),
      unit: "%",
      note: `${totalOccupied} / ${totalCapacity}명 사용 중`,
      icon: "⌂",
      color: "blue",
    },
    {
      label: "운영 시설",
      value: String(facilities.length),
      unit: "개",
      note: `정상 운영 ${normalFacilityCount}개`,
      icon: "⚙",
      color: "purple",
    },
    {
      label: "미처리 돌봄 요청",
      value: String(pendingCareRequestCount),
      unit: "건",
      note: "접수 및 진행 중인 요청",
      icon: "!",
      color: "orange",
    },
  ];

  const requests = careRequests
    .filter((request) =>
      ["PENDING", "IN_PROGRESS"].includes(request.status)
    )
    .sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    )
    .slice(0, 3)
    .map((request) => ({
      name: request.resident?.name ?? "입주민 정보 없음",
      room: request.resident?.roomNumber ?? "-",
      category: request.requestType,
      priority:
        request.priority === "HIGH"
          ? "높음"
          : request.priority === "LOW"
            ? "낮음"
            : "보통",
      status:
        request.status === "PENDING" ? "접수" : "진행 중",
    }));

  const alerts = careRequests
    .filter((request) =>
      ["PENDING", "IN_PROGRESS"].includes(request.status)
    )
    .sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    )
    .slice(0, 3)
    .map((request) => ({
      type: request.priority === "HIGH" ? "긴급" : "일반",
      title: request.requestType,
      detail: `${request.resident?.name ?? "입주민 정보 없음"} 입주민 . ${request.description}`,
      time: request.createdAt?.slice(11, 16) ?? "-",
      color: request.priority === "HIGH" ? "red" : request.status === "PENDING" ? "orange" : "blue",
    }));



  const floors = Array.from(
    new Set(
      rooms
        .map((room) => room.floor).filter((floor): floor is number => floor != null)
    )
  )

    .sort((a, b) => b - a)
    .map((floorNumber) => {
      const floorRooms = rooms.filter(
        (room) => room.floor === floorNumber
      );

      return {
        floor: `${floorNumber}F`,
        used: floorRooms.reduce(
          (sum, room) => sum + room.occupied,
          0
        ),
        total: floorRooms.reduce(
          (sum, room) => sum + room.capacity,
          0
        ),
      };
    });

  const buildingFloorNumbers = Array.from(
    new Set([
      ...rooms.map((room) => room.floor),
      ...facilities.map((facility) =>
        facility.floor),].filter((floor):floor is number => floor != null))
  ).sort((a, b) => b - a);
  const buildingFloors = buildingFloorNumbers.map((floorNumber) => ({
    floor: `${floorNumber}F`,
    rooms: rooms
      .filter((room) => room.floor === floorNumber)
      .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)),
    facilities: facilities.filter(
      (facility) => facility.floor === floorNumber
    ),
  }));



  const currentMenu =
    navItems.find((item) => item.id === activeMenu) ?? navItems[0];

  return (
    <div className="app-shell">
      <Sidebar
        activeMenu={activeMenu}
        onMenuChange={setActiveMenu}
      />

      <main className="main-area">
          <Header
            title={currentMenu.label}
            alerts={alerts}
            username={username}
            onLogout={onLogout}
          />

        <div className="content">
          {activeMenu === "dashboard" ? (
            <>

              <section className="page-heading">
                <div>
                  <div className="eyebrow">SILVER TOWN CONTROL CENTER</div>
                  <h1>통합 관제 대시보드</h1>
                  <p>실버타운의 주요 운영 현황을 한눈에 확인합니다.</p>
                </div>
                <div className="live-badge">
                  <span className="status-dot" />
                  LIVE 운영 현황
                </div>
              </section>

              {dashboardLoading && (
                <p>대시보드 데이터를 불러오는 중입니다...</p>
              )}
              {dashboardError && (
                <p role="alert" style={{ color: "#c45b4b" }}>
                  {dashboardError}
                </p>
              )}

              <section className="stats-grid">
                {stats.map((stat) => (
                  <article className="stat-card" key={stat.label}>
                    <div className="stat-card-top">
                      <span className="stat-label">{stat.label}</span>
                      <span className={`stat-icon ${stat.color}`}>
                        {stat.icon}
                      </span>
                    </div>
                    <div className="stat-value">
                      {stat.value}
                      <small>{stat.unit}</small>
                    </div>
                    <div className="stat-note">{stat.note}</div>
                  </article>
                ))}
              </section>


              <section className="dashboard-grid">
                <article className="panel twin-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">DIGITAL TWIN</span>
                      <h2>시설 배치 현황</h2>
                    </div>
                    <span className="panel-chip">공간 미리보기</span>
                  </div>

                  <div className="twin-visual">
                    <div className="twin-toolbar">
                      <span className="twin-live">
                        <span className="status-dot" /> 실시간 상태
                      </span>
                      <span className="floor-select">
                        전체 {buildingFloors.length}개 층
                      </span>
                    </div>

                    <div className="building-scene">
                      <div className="building-label label-one">생활 공간</div>
                      <div className="building-label label-two">공용 시설</div>

                      <div className="building">
                        <div className="building-roof" />

                        <div
                          className="building-front"
                          style={{
                            gridTemplateRows: `repeat(${Math.max(buildingFloors.length, 1)}, minmax(0, 1fr))`,
                          }}
                        >
                          {buildingFloors.length > 0 ? (
                            buildingFloors.map((floor) => (
                              <div className="building-floor" key={floor.floor}>
                                {floor.rooms.map((room) => (
                                  <span
                                    key={`room-${room.id}`}
                                    className={
                                      room.status === "사용 중"
                                        ? "room-occupied"
                                        : room.status === "공실"
                                          ? "room-available"
                                          : "room-maintenance"
                                    }
                                    title={`${room.roomNumber} · ${room.status} · ${room.occupied}/${room.capacity}명`}
                                  >
                                    {room.roomNumber}
                                  </span>
                                ))}

                                {floor.facilities.map((facility) => (
                                  <span
                                    key={`facility-${facility.id}`}
                                    className="facility-room"
                                    title={`${facility.facilityName} · ${facility.facilityType}`}
                                  >
                                    {facility.facilityName}
                                  </span>
                                ))}
                              </div>
                            ))
                          ) : (
                            <div className="building-floor">
                              <span>등록된 공간 없음</span>
                            </div>
                          )}
                        </div>

                        <div className="building-side" />
                      </div>

                      <div className="scene-caption">
                        실제 객실 · 시설 데이터 기반 층별 배치
                      </div>
                    </div>

                    <div className="twin-legend">
                      <span><i className="legend-dot occupied" /> 사용 중</span>
                      <span><i className="legend-dot available" /> 공실</span>
                      <span><i className="legend-dot maintenance" /> 점검 중</span>
                      <span><i className="legend-dot facility" /> 공용 시설</span>
                    </div>
                  </div>
                </article>
                
              <article className="panel floor-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">ROOM STATUS</span>
                    <h2>층별 객실 현황</h2>
                  </div>
                  <span className="subtle-label">입주 현황</span>
                </div>
                <div className="floor-summary">
                  <div>
                    <strong>{totalOccupied}
                      <span> / {totalCapacity}명</span>
                    </strong>
                    <p>전체 객실 사용 현황</p>
                  </div>
                  <div className="occupancy-rate">{occupancyRate.toFixed(1)}%</div>
                </div>
                <div className="floor-list">
                  {floors.map((floor) => (
                    <div className="floor-row" key={floor.floor}>
                      <span className="floor-name">{floor.floor}</span>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${floor.total > 0 ? (floor.used / floor.total) * 100 : 0 }%` }}
                        />
                      </div>
                      <span className="floor-count">
                        {floor.used}<small>/{floor.total}</small>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="floor-footnote">
                  <span><i className="legend-dot occupied" /> 사용 객실</span>
                  <span><i className="legend-dot available" /> 빈 객실</span>
                </div>
              </article>
            </section>

          <section className="bottom-grid">
            <article className="panel request-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">CARE REQUESTS</span>
                  <h2>최근 돌봄 요청</h2>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActiveMenu("care")}
                >
                  전체 보기 →
                </button>
              </div>
              <div className="request-table-wrap">
                <table className="request-table">
                  <thead>
                    <tr>
                      <th>입주민</th>
                      <th>요청 유형</th>
                      <th>우선순위</th>
                      <th>상태</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={`${request.name}-${request.room}`}>
                        <td>
                          <strong>{request.name}</strong>
                          <small>{request.room}</small>
                        </td>
                        <td>{request.category}</td>
                        <td>
                          <span className={`priority ${request.priority === "높음" ? "high" : "normal"}`}>
                            {request.priority}
                          </span>
                        </td>
                        <td>
                          <span className={`request-status ${request.status === "접수" ? "received" : "working"}`}>
                            {request.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="panel alert-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">RECENT ALERTS</span>
                  <h2>주요 알림</h2>
                </div>
                <span className="alert-count">{alerts.length}건</span>
              </div>
              <div className="alert-list">
                {alerts.length > 0 ? (
                  alerts.map((alert, index) => (
                    <div className="alert-item" key={`${alert.title}-${index}`}>
                      <span className={`alert-symbol ${alert.color}`}>!</span>
                      <div className="alert-content">
                        <div className="alert-title-row">
                          <strong>{alert.title}</strong>
                          <span>{alert.time}</span>
                        </div>
                        <p>{alert.detail}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>현재 진행 중인 주요 알림이 없습니다.</p>
                )}
              </div>
            </article>
          </section>

          <footer className="page-footer">
            <span>SilverLife Digital Twin Management System</span>
            <span>Dashboard · Live Database</span>
          </footer>
        </>
        ) : activeMenu === "digitalTwin" ? (
          <Suspense fallback={<div>3D 디지털 트윈을 불러오는 중...</div>}>
          <DigitalTwinPage />
          </Suspense>
        ) : activeMenu === "residents" ? (
        <ResidentPage />
        ) : activeMenu === "rooms" ? (
        <RoomPage />
        ) : activeMenu === "facilities" ? (
        <FacilityPage />
        ) : activeMenu === "health" ? (
        <HealthPage />
        ) : activeMenu === "care" ? (
        <CarePage />
        ) : (
        <section className="coming-soon panel">
          <div className="coming-icon">{currentMenu.icon}</div>
          <span className="section-kicker">MODULE PREPARATION</span>
          <h1>{currentMenu.label}</h1>
          <p>이 화면은 다음 개발 단계에서 구현할 예정입니다.</p>
          <button
            className="primary-button"
            onClick={() => setActiveMenu("dashboard")}
          >
            대시보드로 돌아가기
          </button>
        </section>
            )}
    </div>
          </main>
      </div>

    );
}
function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [adminUsername, setAdminUsername] = useState("");
  const [showSignup,setShowSignup]  = useState(false);
  const [signupMessage,setSignupMessage] = useState("");
  
  // 새로고침 시 기존 로그인 세션 확인
  useEffect(() => {
    let isMounted = true;

    const checkAuthentication = async () => {
      try {
        await initializeCsrf();

        const result = await getCurrentAdmin();

        if (!isMounted) return;

        if (result.authenticated && result.username) {
          setAdminUsername(result.username);
        }

      } catch (error) {
        console.info("로그인 세션이 없거나 확인할 수 없습니다.");

        if (isMounted) {
          setAdminUsername("");
        }

      } finally {
        if (isMounted) {
          setAuthChecking(false);
        }
      }
    };

    void checkAuthentication();

    return () => {
      isMounted = false;
    };
  }, []);

  // 로그아웃
  const handleLogout = async () => {
    try {
      await logoutAdmin();
      setAdminUsername("");

    } catch (error) {
      window.alert(
        getApiErrorMessage(error, "로그아웃에 실패했습니다.")
      );
    }
  };

  // 인증 상태 확인 중
  if (authChecking) {
    return (
      <div className="auth-loading">
        관리자 인증 상태를 확인하고 있습니다...
      </div>
    );
  }

  if (!adminUsername) {

  // 회원가입 화면
  if (showSignup) {
    return (
      <SignupPage
        onBackToLogin={() => {
          setShowSignup(false);
        }}
        onSignupSuccess={(username) => {
          setSignupMessage(
            `${username} 계정이 생성되었습니다. 로그인해주세요.`
          );

          setShowSignup(false);
        }}
      />
    );
  }

  // 로그인 화면
  return (
    <LoginPage
      onLoginSuccess={(username) => {
        setAdminUsername(username);
        setSignupMessage("");
      }}
      onOpenSignup={() => {
        setSignupMessage("");
        setShowSignup(true);
      }}
      successMessage={signupMessage}
    />
  );
}

  // 인증된 관리자만 기존 대시보드 실행
  return (
    <DashboardApp
      username={adminUsername}
      onLogout={handleLogout}
    />
  );
}

export default App;
