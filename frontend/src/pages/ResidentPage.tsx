import { useEffect, useMemo, useState, useRef } from "react";
import type { FormEvent } from "react";
import "./ResidentPage.css";
import { getApiErrorMessage } from "../api/axiosInstance";
import { getResidents, createResident, updateResident, deleteResident } from "../api/residentApi";
import type { Resident, ResidentCreateRequest } from "../types/resident";
import { getRooms, getRoomOccupancy } from "../api/roomApi";
import type { RoomWithOccupancy } from "../api/roomApi";

function getTodayDateString() : string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth()+1).padStart(2,"0");
  const day = String(today.getDate()).padStart(2,"0");

  return `${year}-${month}-${day}`;
}

function calculateAge(birthDate: string): number {
  const birth = new Date(`${birthDate}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();

  const birthdayPassed = today.getMonth() > birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());

  if (!birthdayPassed) {
    age--;
  }
  return age;

}


function ResidentPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("전체");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFromError] = useState("");
  const [editingResident, setEditingResident] = useState<Resident | null>(null);
  const [rooms, setRooms] = useState<RoomWithOccupancy[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [roomError, setRoomError] = useState("");


  // 입주민 목록 조회
  useEffect(() => {
    let isMounted = true;

    const loadResidents = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getResidents();

        if (isMounted) {
          setResidents(data);
        }
      } catch (error) {
        console.error("입주민 목록 조회 실패:", error);

        if (isMounted) {
          setError(
            getApiErrorMessage(
              error,
              "입주민 목록을 불러오지 못했습니다."
            )
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadResidents();

    return () => {
      isMounted = false;
    };
  }, []);

  // 객실 목록 및 입주 인원 조회
  useEffect(() => {
    let isMounted = true;

    const loadRooms = async () => {
      try {
        setRoomsLoading(true);
        setRoomError("");

        const data = await getRooms();

        const roomsWithOccupancy = await Promise.all(
          data.map(async (room) => {
            const occupied = await getRoomOccupancy(room.id);

            return {
              ...room,
              occupied,
            };
          })
        );

        if (isMounted) {
          setRooms(roomsWithOccupancy);
        }
      } catch (error) {
        console.error("객실 목록 조회 실패:", error);

        if (isMounted) {
          setRoomError(
            getApiErrorMessage(error, "객실 정보를 불러오지 못했습니다.")
          );
        }
      } finally {
        if (isMounted) {
          setRoomsLoading(false);
        }
      }
    };

    void loadRooms();

    return () => {
      isMounted = false;
    };
  }, []);


    

  const [form, setForm] = useState({
    name: "",
    gender: "여성",
    birthDate: "",
    roomNumber: "",
    careLevel: "일반",
  });

  const filteredResidents = useMemo(() => {
    return residents.filter((resident) => {
      const keyword = search.trim().toLowerCase();

      const matchesSearch = resident.name.toLowerCase().includes(keyword) || (resident.roomNumber ?? "").toLowerCase().includes(keyword);

      const matchesStatus = statusFilter === "전체" || resident.status == statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [residents, search, statusFilter]);

  const handleRegister = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setFromError("");

    if (submittingRef.current) return;

    const newResident: ResidentCreateRequest = {
      name: form.name.trim(),
      gender: form.gender,
      birthDate: form.birthDate,
      age: calculateAge(form.birthDate),
      roomNumber: form.roomNumber.trim(),
      careLevel: form.careLevel,
      status: editingResident?.status || "입주 중",
    };

    submittingRef.current = true;

    try {
      if (!newResident.roomNumber && !editingResident) {
        setFromError("배정할 객실을 선택해 주세요.");
        return;
      }
      const selectedRoom = rooms.find(
        (room) => room.roomNumber === newResident.roomNumber
      );
      if (newResident.roomNumber && !selectedRoom) {
        setFromError("선택한 객실 정보를 찾을 수 없습니다.");
        return;
      }
      const isSameRoom = editingResident?.roomNumber === newResident.roomNumber;

      if (selectedRoom && !isSameRoom && selectedRoom.status === "점검 중") {
        setFromError("점검중인 객실은 배정할 수 없습니다.");
        return;
      }

      if (selectedRoom && !isSameRoom && selectedRoom.occupied >= selectedRoom.capacity) {
        setFromError("선택한 객실의 정원이 초과되었습니다.");
        return;
      }

      // 생년월일 형식 통일
      const normalizeBirthDate = (
        value: string | null | undefined
      ) => value ? value.slice(0, 10) : "";
      // 동일 이름 + 생년월일 확인
      const duplicateResident = residents.some(
        (resident) =>
          (!editingResident || resident.id !== editingResident.id) &&
          resident.name.trim().toUpperCase() === newResident.name.trim().toLowerCase() &&
          normalizeBirthDate(resident.birthDate) ===
          normalizeBirthDate(newResident.birthDate)
      );

      console.log("중복 검사 결과:", {
        duplicateResident,
        input: newResident.birthDate,
        existing: residents.map((resident) => ({
          name: resident.name,
          birthDate: resident.birthDate,
        })),
      });

      if (duplicateResident) {
        window.alert(
          "동일한 이름과 생년월일을 가진 입주민이 이미 등록되어 있습니다."
        );
        return;
      }

      setIsSubmitting(true);
      setError("");

      const savedResident = editingResident ? await updateResident(editingResident.id, newResident) : await createResident(newResident);

      setResidents((previous) => editingResident ? previous.map((resident) => resident.id === savedResident.id ? savedResident : resident) : [savedResident, ...previous]);

      const previousRoomNumber =
        editingResident?.roomNumber ?? "";

      const savedRoomNumber =
        savedResident.roomNumber ?? "";

      const wasOccupying =
        !!editingResident &&
        editingResident.status !== "퇴소" &&
        !!previousRoomNumber;

      const willOccupy =
        savedResident.status !== "퇴소" &&
        !!savedRoomNumber;

      setRooms((previous) =>
        previous.map((room) => {
          let change = 0;

          if (wasOccupying && room.roomNumber === previousRoomNumber) {
            change--;
          }

          if (willOccupy && room.roomNumber === savedRoomNumber) {
            change++;
          }

          return {
            ...room,
            occupied: Math.max(0, room.occupied + change),
          };
        })
      );

      setEditingResident(null);
      setFromError("");

      setForm({
        name: "",
        gender: "여성",
        birthDate: "",
        roomNumber: "",
        careLevel: "일반",
      });

      setIsModalOpen(false);

    } catch (error) {
      console.error("입주민 등록 실패:", error);
      setFromError(
        getApiErrorMessage(error, "입주민 등록에 실패했습니다.")
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };
  const handleDelete = async (resident: Resident) => {
    const confirmed = window.confirm(
      `${resident.name} 입주민 정보를 삭제하시겠습니까?\n건강 기록이나 돌봄 요청 이력이 있으면 삭제할 수 없습니다.`
    );
    if (!confirmed) return;
    try {
      await deleteResident(resident.id);
      setResidents((previous) =>
        previous.filter((item) => item.id !== resident.id));
      if (resident.status !== "퇴소" && resident.roomNumber) {
        setRooms((previous) =>
          previous.map((room) =>
            room.roomNumber === resident.roomNumber
              ? {
                ...room,
                occupied: Math.max(0, room.occupied - 1),
              }
              : room
          )
        );
      }
      window.alert("입주민 정보가 삭제되었습니다.");
    } catch (error) {
      console.error("입주민 삭제 실패:", error);

      window.alert(getApiErrorMessage(error, "입주민 삭제에 실패했습니다."));
    }
  };

  const openCrateModal = () => {
    setEditingResident(null);

    setForm({
      name: "",
      gender: "여성",
      birthDate: "",
      roomNumber: "",
      careLevel: "일반",
    });
    setFromError("");
    setIsModalOpen(true);
  };
  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setEditingResident(null);
    setFromError("");

    setForm({
      name: "",
      gender: "여성",
      birthDate: "",
      roomNumber: "",
      careLevel: "일반",
    });
  }

  const handleEdit = (resident: Resident) => {
    setEditingResident(resident);

    setForm({
      name: resident.name,
      gender: resident.gender || "여성",
      birthDate: resident.birthDate?.slice(0, 10) || "",
      roomNumber: resident.roomNumber || "",
      careLevel: resident.careLevel || "일반",
    });

    setFromError("");
    setIsModalOpen(true);
  };

  const activeCount = residents.filter(
    (resident) => resident.status === "입주 중"
  ).length;

  const outingCount = residents.filter(
    (resident) => resident.status === "외출 중"
  ).length;

  const getStatusClass = (status: string) => {
    if (status === "입주 중") return "resident-active";
    if (status === "외출 중") return "resident-outing";
    return "resident-left";
  };

  return (
    <div className="resident-page">
      <section className="resident-heading">
        <div>
          <span className="resident-eyebrow">RESIDENT MANAGEMENT</span>
          <h1>입주민 관리</h1>
          <p>입주민 정보와 생활 상태를 확인하고 관리합니다.</p>
        </div>

        <button
          className="resident-primary-button"
          onClick={openCrateModal}
        >
          <span>＋</span> 입주민 등록
        </button>
      </section>

      <section className="resident-summary">
        <article>
          <span>전체 등록 인원</span>
          <strong>{residents.length}<small>명</small></strong>
        </article>
        <article>
          <span>입주 중</span>
          <strong>{activeCount}<small>명</small></strong>
        </article>
        <article>
          <span>외출 중</span>
          <strong>{outingCount}<small>명</small></strong>
        </article>
      </section>

      <section className="resident-list-panel">
        <div className="resident-list-heading">
          <div>
            <h2>입주민 목록</h2>
            <p>등록된 입주민 정보를 확인할 수 있습니다.</p>
          </div>
          <span className="resident-total">
            총 {filteredResidents.length}명
          </span>
        </div>

        <div className="resident-toolbar">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="이름 또는 객실 번호 검색"
            aria-label="이름 또는 객실 번호 검색"
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="입주 상태 필터"
          >
            <option value="전체">전체 상태</option>
            <option value="입주 중">입주 중</option>
            <option value="외출 중">외출 중</option>
            <option value="퇴소">퇴소</option>
          </select>
        </div>

        <div className="resident-table-wrap">
          <table className="resident-table">
            <thead>
              <tr>
                <th>번호</th>
                <th>입주민</th>
                <th>성별</th>
                <th>나이</th>
                <th>객실</th>
                <th>돌봄 등급</th>
                <th>입주 상태</th>
                <th>관리</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="resident-empty">
                    입주민 정보를 불러오는 중입니다...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="resident-empty">
                    {error}
                  </td>
                </tr>
              ) : filteredResidents.length > 0 ? (
                filteredResidents.map((resident) => (
                  <tr key={resident.id}>
                    <td>{resident.id}</td>
                    <td>
                      <strong className="resident-name">
                        {resident.name}
                      </strong>
                    </td>
                    <td>{resident.gender || "-"}</td>
                    <td>{resident.age ?? "-"}{resident.age != null ? "세" : ""}</td>
                    <td>{resident.roomNumber || "-"}</td>
                    <td>
                      <span className="care-level">
                        {resident.careLevel || "미지정"}
                      </span>
                    </td>
                    <td>
                      <span className={`resident-status ${getStatusClass(resident.status || "")}`}>
                        {resident.status || "미지정"}
                      </span>
                    </td>
                    <td>
                      <div className="resident-row-actions">
                        <button
                          type="button"
                          className="resident-edit-button"
                          onClick={() => handleEdit(resident)}
                        >
                          수정
                        </button>

                        <button
                          type="button"
                          className="resident-delete-button"
                          onClick={() => handleDelete(resident)}
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>

                ))
              ) : (
                <tr>
                  <td className="resident-empty" colSpan={8}>
                    검색 결과가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen && (
        <div
          className="resident-modal-backdrop"
          onClick={closeModal}
        >
          <form
            className="resident-modal"
            onSubmit={handleRegister}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="resident-modal-heading">
              <div>
                <span className="resident-eyebrow">
                  {editingResident ? "EDIT RESIDENT" : "NEW RESIDENT"}
                </span>
                <h2>{editingResident ? "입주민 정보 수정" : "입주민 등록"}</h2>
              </div>
              <button
                type="button"
                className="resident-close-button"
                onClick={closeModal}
                aria-label="닫기"
              >
                ×
              </button>
            </div>

            <label>
              이름
              <input
                required
                maxLength={30}
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="입주민 이름"
              />
            </label>
            <div className="resident-form-row resident-personal-row">
              <label>
                성별
                <select
                  value={form.gender}
                  onChange={(event) =>
                    setForm({ ...form, gender: event.target.value })
                  }
                >
                  <option value="여성">여성</option>
                  <option value="남성">남성</option>
                </select>
              </label>

              <label className="resident-birthdate-field">
                생년월일
                <div className="resident-birthdate-input-row">
                  <input
                    type="date"
                    required
                    max={getTodayDateString()}
                    value={form.birthDate}
                    onChange={(event) =>
                      setForm({ ...form, birthDate: event.target.value })
                    }
                  />

                  {form.birthDate && (
                    <span className="resident-age-badge">
                      만 {calculateAge(form.birthDate)}세
                    </span>
                  )}
                </div>
              </label>
            </div>

            <label>
              객실 배정
              <select required={!editingResident}
                value={form.roomNumber}
                disabled={roomsLoading || !!roomError}
                onChange={(event) => {
                  setForm({
                    ...form,
                    roomNumber: event.target.value,
                  });
                  setFromError("");
                }}
              >
                <option value="">
                  {roomsLoading ? "객실 정보를 불러오는 중..." : editingResident ? "객실 미배정" : "객실을 선택해 주세요"}
                </option>
                {rooms.map((room) => {
                  const isCurrentRoom = editingResident?.roomNumber === room.roomNumber;
                  const isUnavailable = !isCurrentRoom && (room.status === "점검 중" || room.occupied >= room.capacity);
                  return (
                    <option
                      key={room.id}
                      value={room.roomNumber}
                      disabled={isUnavailable}
                    >
                      {`${room.roomNumber} (${room.occupied}/${room.capacity}명)${
                        room.status === "점검 중"
                          ? " · 점검 중"
                          : isUnavailable
                            ? " · 정원 초과"
                            : ""
                      }`}
                    </option>
                  );
                })}
              </select>
              {roomError && (<small role="alert">{roomError}</small>)}
            </label>

            <label>
              돌봄 등급
              <select
                value={form.careLevel}
                onChange={(event) =>
                  setForm({ ...form, careLevel: event.target.value })
                }
              >
                <option>일반</option>
                <option>주의</option>
                <option>집중</option>
              </select>
            </label>
            {formError && (
              <div className="resident-form-error" role="alert">
                {formError}
              </div>
            )}
            <div className="resident-modal-actions">
              <button
                type="button"
                className="resident-cancel-button"
                onClick={closeModal}
              >
                취소
              </button>
              <button type="submit" className="resident-primary-button" disabled={isSubmitting}>
                {isSubmitting ? "처리 중..." : editingResident ? "수정하기" : "등록하기"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ResidentPage;
