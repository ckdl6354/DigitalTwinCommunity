import { useMemo, useState, useEffect } from "react";
import { getCareRequests, createCareRequest, updateCareRequestStatus, deleteCareRequest } from "../api/careRequestApi";
import type { FormEvent } from "react";
import { getResidents } from "../api/residentApi";
import type { Resident } from "../types/resident";
import "./CarePage.css";

type CareRequest = {
  id: number;
  residentId: number;
  residentName: string;
  roomNumber: string;
  requestType: string;
  description: string;
  priority: "높음" | "보통" | "낮음";
  status: "접수" | "진행 중" | "완료" | "취소";
  createdAt: string;
  completedAt: string;
};
type CareForm = {
  residentId: number | "";
  requestType: string;
  description: string;
  priority: CareRequest["priority"];
};
const requestTypes = [
  "건강 확인",
  "생활 지원",
  "식사 지원",
  "시설 점검",
  "이동 지원",
  "기타",
];

function getLocalDateTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;

  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function formatDateTime(value: string) {
  if (!value) return "-";
  return value.replace("T", " ");
}

function CarePage() {
  const [requests, setRequests] = useState<CareRequest[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("전체");
  const [priorityFilter, setPriorityFilter] = useState("전체");
  const [typeFilter, setTypeFilter] = useState("전체");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [residentOptions, setResidentOptions] = useState<Resident[]>([]);

  useEffect(() => {
    const loadResidents = async () => {
      try {
        const data = await getResidents();

        setResidentOptions(data);

        if (data.length > 0) {
          setForm((previous) => ({
            ...previous,
            residentId: data[0].id,
          }));
        }
      } catch (error) {
        console.error("입주자 목록 조회 실패:", error);
        alert("입주자 목록을 불러오지 못했습니다.");
      }
    };

    loadResidents();
  }, []);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const data = await getCareRequests();
        const mappedRequests: CareRequest[] = data.map((request) => ({
          id: request.id,
          residentId: request.resident?.id ?? 0,
          residentName: request.resident?.name ?? "입주민 정보 없음",
          roomNumber: request.resident?.roomNumber ?? "-",
          requestType: request.requestType,
          description: request.description,

          priority:
            request.priority === "HIGH" ? "높음"
              : request.priority === "LOW" ? "낮음" : "보통",
          status:
            request.status === "PENDING" ? "접수"
              : request.status === "IN_PROGRESS" ? "진행 중"
                : request.status === "COMPLETED" ? "완료" : "취소",

          createdAt: request.createdAt ?? "",
          completedAt: request.completedAt ?? "",
        }));
        setRequests(mappedRequests);
      } catch (error) {
        console.error("돌봄 요청 조회 실패:", error);
        alert("돌봄 요청 목록을 불러오지 못했습니다.");
      }
    };
    loadRequests();
  }, [])



  const [form, setForm] = useState<CareForm>({
    residentId: "",
    requestType: "생활 지원",
    description: "",
    priority: "보통",
  });

  const pendingCount = requests.filter(
    (request) => request.status === "접수"
  ).length;

  const progressCount = requests.filter(
    (request) => request.status === "진행 중"
  ).length;

  const completedCount = requests.filter(
    (request) => request.status === "완료"
  ).length;

    const highPriorityCount = requests.filter(
      (request) =>
        request.priority === "높음" &&
        request.status !== "완료" &&
        request.status !== "취소"
    ).length;

  const filteredRequests = useMemo(() => {
    return requests
      .filter((request) => {
        const keyword = search.trim().toLowerCase();

        const matchesSearch =
          request.residentName.toLowerCase().includes(keyword) ||
          request.roomNumber.toLowerCase().includes(keyword) ||
          request.description.toLowerCase().includes(keyword) ||
          request.requestType.toLowerCase().includes(keyword);

        const matchesStatus =
          statusFilter === "전체" ||
          request.status === statusFilter;

        const matchesPriority =
          priorityFilter === "전체" ||
          request.priority === priorityFilter;

        const matchesType =
          typeFilter === "전체" ||
          request.requestType === typeFilter;

        return (
          matchesSearch &&
          matchesStatus &&
          matchesPriority &&
          matchesType
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    requests,
    search,
    statusFilter,
    priorityFilter,
    typeFilter,
  ]);

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const resident =
      form.residentId === "" ? undefined : residentOptions.find(
          (item) => item.id === form.residentId
      );

    if (!resident) {
      alert("입주민을 선택해 주세요.");
      return;
    }

    if (!form.description.trim()) {
      alert("요청 내용을 입력해 주세요.");
      return;
    }

    const priorityMap: Record<CareRequest["priority"], string> = {
      높음: "HIGH",
      보통: "MEDIUM",
      낮음: "LOW",
    };

    try {

      const savedRequest = await createCareRequest(resident.id, {
        requestType: form.requestType,
        description: form.description.trim(),
        priority: priorityMap[form.priority],
      });

      const newRequest: CareRequest = {
        id: savedRequest.id,
        residentId: savedRequest.resident?.id ?? resident.id,
        residentName: savedRequest.resident?.name ?? resident.name,
        roomNumber: savedRequest.resident?.roomNumber ?? resident.roomNumber ?? "-",
        requestType: savedRequest.requestType,
        description: savedRequest.description,
        priority: savedRequest.priority === "HIGH" ? "높음" : savedRequest.priority === "LOW" ? "낮음" : "보통",
        status: savedRequest.status === "PENDING" ? "접수" : savedRequest.status === "IN_PROGRESS" ? "진행 중"
          : savedRequest.status === "COMPLETED" ? "완료" : "취소",
        createdAt: savedRequest.createdAt ?? getLocalDateTime(),
        completedAt: savedRequest.completedAt ?? "",
      };

      setRequests((previous) => [newRequest, ...previous]);

      setSearch("");
      setStatusFilter("전체");
      setPriorityFilter("전체");
      setTypeFilter("전체");

      setForm({
        residentId: residentOptions[0]?.id ?? "",
        requestType: "생활 지원",
        description: "",
        priority: "보통",
      });

      setIsModalOpen(false);

      alert("돌봄 요청이 등록되었습니다.");
    } catch (error) {
      console.error("돌봄 요청 등록 실패:", error);
      alert("돌봄 요청 등록에 실패했습니다. 백엔드 콘솔을 확인해주세요.");
    }
  };

  // 돌봄 요청 상태 변경
  const handleStatusChange = async (id: number) => {
    const targetRequest = requests.find(
      (request) => request.id === id
    );

    if (!targetRequest) return;

    let nextStatus: string;

    if (targetRequest.status === "접수") {
      nextStatus = "IN_PROGRESS";
    } else if (targetRequest.status === "진행 중") {
      nextStatus = "COMPLETED";
    } else {
      return;
    }

    try {
      const updatedRequest = await updateCareRequestStatus(
        id,
        nextStatus
      );

      const statusMap: Record<string, CareRequest["status"]> = {
        PENDING: "접수",
        IN_PROGRESS: "진행 중",
        COMPLETED: "완료",
        CANCELLED: "취소",
      };

      setRequests((previous) =>
        previous.map((request) =>
          request.id === id
            ? {
              ...request,
              status: statusMap[updatedRequest.status] ?? request.status,
              completedAt:
                updatedRequest.completedAt ?? request.completedAt,
            }
            : request
        )
      );
    } catch (error) {
      console.error("돌봄 요청 상태 변경 실패:", error);
      alert("상태 변경에 실패했습니다.");
    }
  };

  // 돌봄 요청 삭제
  const handleDelete = async (id: number) => {
    const target = requests.find(
      (request) => request.id === id
    );

    if (!target) return;

    const confirmed = window.confirm(
      `${target.residentName} 입주민의 돌봄 요청을 삭제하시겠습니까?`
    );

    if (!confirmed) return;

    try {
      await deleteCareRequest(id);

      setRequests((previous) =>
        previous.filter((request) => request.id !== id)
      );

      alert("돌봄 요청이 삭제되었습니다.");
    } catch (error) {
      console.error("돌봄 요청 삭제 실패:", error);
      alert("돌봄 요청 삭제에 실패했습니다.");
    }
  };

      // 돌봄 요청 취소
    const handleCancel = async (id: number) => {
      const target = requests.find((request) => request.id === id);

      if (!target) return;

      if (!window.confirm("이 돌봄 요청을 취소하시겠습니까?")) {
        return;
      }

      try {
        await updateCareRequestStatus(id, "CANCELLED");

        setRequests((previous) =>
          previous.map((request) =>
            request.id === id
              ? { ...request, status: "취소" }
              : request
          )
        );

        alert("돌봄 요청이 취소되었습니다.");
      } catch (error) {
        console.error("돌봄 요청 취소 실패:", error);
        alert("돌봄 요청 취소에 실패했습니다.");
      }
    };


  const getStatusClass = (status: CareRequest["status"]) => {
    if (status === "접수") return "care-status-received";
    if (status === "진행 중") return "care-status-progress";
    return "care-status-completed";
  };

  const getPriorityClass = (priority: CareRequest["priority"]) => {
    if (priority === "높음") return "care-priority-high";
    if (priority === "보통") return "care-priority-normal";
    return "care-priority-low";
  };

  return (
    <div className="care-page">
      <section className="care-heading">
        <div>
          <span className="care-eyebrow">CARE REQUEST MANAGEMENT</span>
          <h1>돌봄 요청</h1>
          <p>
            입주민의 요청을 확인하고 처리 진행 상황을 관리합니다.
          </p>
        </div>

        <button
          className="care-primary-button"
          onClick={() => setIsModalOpen(true)}
        >
          <span>＋</span> 요청 등록
        </button>
      </section>

      <section className="care-summary">
        <article className="care-summary-card">
          <div className="care-summary-top">
            <span>전체 요청</span>
            <span className="care-icon green">▤</span>
          </div>
          <strong>{requests.length}<small>건</small></strong>
          <p>누적 돌봄 요청</p>
        </article>

        <article className="care-summary-card">
          <div className="care-summary-top">
            <span>접수 대기</span>
            <span className="care-icon orange">◷</span>
          </div>
          <strong>{pendingCount}<small>건</small></strong>
          <p>처리가 시작되지 않은 요청</p>
        </article>

        <article className="care-summary-card">
          <div className="care-summary-top">
            <span>진행 중</span>
            <span className="care-icon blue">↻</span>
          </div>
          <strong>{progressCount}<small>건</small></strong>
          <p>현재 처리 중인 요청</p>
        </article>

        <article className="care-summary-card">
          <div className="care-summary-top">
            <span>높은 우선순위</span>
            <span className="care-icon purple">!</span>
          </div>
          <strong>{highPriorityCount}<small>건</small></strong>
          <p>완료되지 않은 높은 우선순위 요청</p>
        </article>
      </section>

      <section className="care-progress-panel">
        <div className="care-progress-heading">
          <div>
            <span className="care-eyebrow">REQUEST OVERVIEW</span>
            <h2>요청 처리 현황</h2>
          </div>
          <span className="care-completed-label">
            완료 {completedCount}건
          </span>
        </div>

        <div className="care-progress-bar">
          <div
            className="care-progress-received"
            style={{
              width: `${requests.length ? pendingCount / requests.length * 100 : 0}%`,
            }}
          />
          <div
            className="care-progress-working"
            style={{
              width: `${requests.length ? progressCount / requests.length * 100 : 0}%`,
            }}
          />
          <div
            className="care-progress-done"
            style={{
              width: `${requests.length ? completedCount / requests.length * 100 : 0}%`,
            }}
          />
        </div>

        <div className="care-progress-legend">
          <span>
            <i className="care-legend-dot received" />
            접수 {pendingCount}건
          </span>
          <span>
            <i className="care-legend-dot working" />
            진행 중 {progressCount}건
          </span>
          <span>
            <i className="care-legend-dot done" />
            완료 {completedCount}건
          </span>
        </div>
      </section>

      <section className="care-list-panel">
        <div className="care-list-heading">
          <div>
            <h2>돌봄 요청 목록</h2>
            <p>요청 내용과 처리 상태를 확인하고 업데이트합니다.</p>
          </div>
          <span className="care-total">
            총 {filteredRequests.length}건
          </span>
        </div>

        <div className="care-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="입주민, 객실, 요청 내용 검색"
            aria-label="돌봄 요청 검색"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="처리 상태 필터"
          >
            <option value="전체">전체 상태</option>
            <option value="접수">접수</option>
            <option value="진행 중">진행 중</option>
            <option value="완료">완료</option>
            <option value="취소">취소</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="우선순위 필터"
          >
            <option value="전체">전체 우선순위</option>
            <option value="높음">높음</option>
            <option value="보통">보통</option>
            <option value="낮음">낮음</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="요청 유형 필터"
          >
            <option value="전체">전체 요청 유형</option>
            {requestTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="care-table-wrap">
          <table className="care-table">
            <thead>
              <tr>
                <th>입주민</th>
                <th>요청 유형 및 내용</th>
                <th>우선순위</th>
                <th>접수 일시</th>
                <th>처리 상태</th>
                <th>처리 관리</th>
              </tr>
            </thead>

            <tbody>
              {filteredRequests.length > 0 ? (
                filteredRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong className="care-resident-name">
                        {request.residentName}
                      </strong>
                      <small className="care-room-number">
                        {request.roomNumber}
                      </small>
                    </td>

                    <td className="care-request-description">
                      <strong>{request.requestType}</strong>
                      <span>{request.description}</span>
                    </td>

                    <td>
                      <span className={`care-priority ${getPriorityClass(request.priority)}`}>
                        {request.priority}
                      </span>
                    </td>

                    <td>
                      <span className="care-date">
                        {formatDateTime(request.createdAt)}
                      </span>
                      {request.completedAt && (
                        <small className="care-completed-date">
                          완료: {formatDateTime(request.completedAt)}
                        </small>
                      )}
                    </td>

                    <td>
                      <span className={`care-status ${getStatusClass(request.status)}`}>
                        {request.status}
                      </span>
                    </td>
                      <td>
                        {request.status === "접수" ||
                      request.status === "진행 중" ? (
                        <>
                          <button
                            type="button"
                            className="care-action-button"
                            onClick={() => handleStatusChange(request.id)}
                          >
                            {request.status === "접수" ? "처리 시작" : "완료 처리"}
                          </button>

                          <button
                            type="button"
                            className="care-action-button"
                            onClick={() => handleCancel(request.id)}
                          >
                            취소
                          </button>
                        </>
                      ) : (
                        <span className="care-finished-text">
                          {request.status === "완료" ? "처리 완료" : "취소된 요청"}
                        </span>
                      )}

                      <button
                        type="button"
                        className="care-action-button"
                        onClick={() => handleDelete(request.id)}
                      >
                        삭제
                      </button>
                    </td>
                      
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="care-empty">
                    검색 조건에 맞는 요청이 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen && (
        <div
          className="care-modal-backdrop"
          onClick={() => setIsModalOpen(false)}
        >
          <form
            className="care-modal"
            onSubmit={handleRegister}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="care-modal-heading">
              <div>
                <span className="care-eyebrow">NEW CARE REQUEST</span>
                <h2>돌봄 요청 등록</h2>
              </div>

              <button
                type="button"
                className="care-close-button"
                onClick={() => setIsModalOpen(false)}
                aria-label="닫기"
              >
                ×
              </button>
            </div>

            <label>
              입주민
              <select
                required
                value={form.residentId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    residentId: event.target.value
                      ? Number(event.target.value)
                      : "",
                  })
                }
              >
                <option value="">입주민을 선택해 주세요</option>

                {residentOptions.map((resident) => (
                  <option key={resident.id} value={resident.id}>
                    {resident.name} (
                    {resident.roomNumber ?? "객실 미배정"} · #{resident.id}
                    )
                  </option>
                ))}
              </select>
            </label>

            <div className="care-form-row">
              <label>
                요청 유형
                <select
                  value={form.requestType}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      requestType: event.target.value,
                    })
                  }
                >
                  {requestTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                우선순위
                <select
                  value={form.priority}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      priority: event.target.value as CareRequest["priority"],
                    })
                  }
                >
                  <option value="높음">높음</option>
                  <option value="보통">보통</option>
                  <option value="낮음">낮음</option>
                </select>
              </label>
            </div>

            <label>
              요청 내용
              <textarea
                required
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                placeholder="요청 내용을 입력해 주세요."
              />
            </label>

            <div className="care-modal-notice">
              등록된 요청은 처음에 '접수' 상태로 저장됩니다.
            </div>

            <div className="care-modal-actions">
              <button
                type="button"
                className="care-cancel-button"
                onClick={() => setIsModalOpen(false)}
              >
                취소
              </button>
              <button type="submit" className="care-primary-button">
                등록하기
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default CarePage;
