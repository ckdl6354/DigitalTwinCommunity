
package com.digitaltwin.community.resident.service;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.Objects;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.digitaltwin.community.careRequest.repository.CareRequestRepository;
import com.digitaltwin.community.health.repository.HealthRecordRepository;
import com.digitaltwin.community.resident.entity.Resident;
import com.digitaltwin.community.resident.repository.ResidentRepository;
import com.digitaltwin.community.room.entity.Room;
import com.digitaltwin.community.room.repository.RoomRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class ResidentServiceImpl implements ResidentService {

    private final ResidentRepository residentRepository;
    private final RoomRepository roomRepository;
    private final HealthRecordRepository healthRecordRepository;
    private final CareRequestRepository careRequestRepository;

    // 프로젝트에서 사용하는 허용값
    private static final Set<String> GENDERS =
            Set.of("남성", "여성");

    private static final Set<String> CARE_LEVELS =
            Set.of("일반", "주의", "집중");

    private static final Set<String> STATUSES =
            Set.of("입주 중", "외출 중", "퇴소");

    // =========================
    // 입주민 등록
    // =========================
    @Override
    public Resident save(Resident resident) {

        validateResident(resident);

        if (resident.getId() != null) {
            throw new IllegalArgumentException(
                    "신규 등록에는 ID를 입력하지 마세요.");
        }

        validateDuplicateResident(
                resident.getName(),
                resident.getBirthDate(),
                null
        );

        if (resident.getRoom() != null) {

            Long roomId = resident.getRoom().getId();

            if (roomId == null) {
                throw new IllegalArgumentException(
                        "객실 ID가 필요합니다.");
            }

            assignRoomEntity(resident, roomId);

        } else if (StringUtils.hasText(resident.getRoomNumber())) {

            Room room = roomRepository.findByRoomNumber(
                    resident.getRoomNumber());

            if (room == null) {
                throw new IllegalArgumentException(
                        "존재하지 않는 객실입니다.");
            }

            assignRoomEntity(resident, room.getId());
        }

        return residentRepository.save(resident);
    }

    // =========================
    // 전체 입주민 조회
    // =========================
    @Override
    @Transactional(readOnly = true)
    public List<Resident> findAll() {
        return residentRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Resident> findAll(Pageable pageable) {
        return residentRepository.findAll(pageable);
    }

    // =========================
    // 입주민 상세 조회
    // =========================
    @Override
    @Transactional(readOnly = true)
    public Resident findById(Long id) {

        return residentRepository.findById(id)
                .orElseThrow(() ->
                    new IllegalArgumentException(
                            "입주자를 찾을 수 없습니다."));
    }

    // =========================
    // 이름 검색
    // =========================
    @Override
    @Transactional(readOnly = true)
    public Page<Resident> searchByName(
            String name, Pageable pageable) {

        if (!StringUtils.hasText(name)) {
            throw new IllegalArgumentException(
                    "검색할 이름을 입력해야 합니다.");
        }

        return residentRepository
                .findByNameContainingIgnoreCase(
                        name.trim(), pageable);
    }

    // =========================
    // 입주 상태별 조회
    // =========================
    @Override
    @Transactional(readOnly = true)
    public Page<Resident> findByStatus(
            String status, Pageable pageable) {

        if (!StringUtils.hasText(status)) {
            throw new IllegalArgumentException(
                    "입주 상태를 입력해야 합니다.");
        }

        return residentRepository.findByStatus(
                status.trim(), pageable);
    }

    // =========================
    // 입주민 수정
    // =========================
    @Override
    public Resident update(Long id, Resident updatedResident) {

        validateResident(updatedResident);

        Resident resident = findById(id);

        // 본인 ID를 제외한 중복 검사
        validateDuplicateResident(
                updatedResident.getName(),
                updatedResident.getBirthDate(),
                id
        );

        resident.setName(updatedResident.getName());
        resident.setAge(updatedResident.getAge());
        resident.setGender(updatedResident.getGender());
        resident.setBirthDate(updatedResident.getBirthDate());
        resident.setCareLevel(updatedResident.getCareLevel());
        resident.setStatus(updatedResident.getStatus());
        resident.setAdmissionDate(updatedResident.getAdmissionDate());

        if (updatedResident.getRoom() != null) {

            Long roomId = updatedResident.getRoom().getId();

            if (roomId == null) {
                throw new IllegalArgumentException(
                        "객실 ID가 필요합니다.");
            }

            assignRoomEntity(resident, roomId);

        } else if (StringUtils.hasText(
                updatedResident.getRoomNumber())) {

            Room room = roomRepository.findByRoomNumber(
                    updatedResident.getRoomNumber());

            if (room == null) {
                throw new IllegalArgumentException(
                        "존재하지 않는 객실입니다.");
            }

            assignRoomEntity(resident, room.getId());

        } else {
            resident.setRoom(null);
            resident.setRoomNumber(null);
        }

        return residentRepository.save(resident);
    }

    // =========================
    // 객실 배정
    // =========================
    @Override
    public Resident assignRoom(Long residentId, Long roomId) {

        Resident resident = findById(residentId);

        assignRoomEntity(resident, roomId);

        return residentRepository.save(resident);
    }

    // =========================
    // 객실 배정 해제
    // =========================
    @Override
    public Resident unassignRoom(Long residentId) {

        Resident resident = findById(residentId);

        resident.setRoom(null);
        resident.setRoomNumber(null);

        return residentRepository.save(resident);
    }

    // =========================
    // 객실 배정 공통 로직
    // =========================
    private void assignRoomEntity(
            Resident resident, Long roomId) {

        Room room = roomRepository.findByIdForUpdate(roomId)
                .orElseThrow(() ->
                    new IllegalArgumentException(
                            "객실을 찾을 수 없습니다."));

        if (room.getCapacity() == null
                || room.getCapacity() <= 0) {

            throw new IllegalStateException(
                    "객실 정원을 확인할 수 없습니다.");
        }

        boolean alreadyAssigned = false;

        if (resident.getId() != null) {

            if (resident.getRoom() != null
                    && Objects.equals(
                            resident.getRoom().getId(), roomId)) {

                alreadyAssigned = true;

            } else if (resident.getRoom() == null
                    && Objects.equals(
                            resident.getRoomNumber(),
                            room.getRoomNumber())) {

                alreadyAssigned = true;
            }
        }

        if (!alreadyAssigned) {

            long occupied =
                    residentRepository.countOccupantsByRoom(
                            room.getId(),
                            room.getRoomNumber());

            if (occupied >= room.getCapacity()) {
                throw new IllegalStateException(
                        "객실 정원을 초과했습니다.");
            }
        }

        resident.setRoom(room);
        resident.setRoomNumber(room.getRoomNumber());
    }

    // =========================
    // 입주민 삭제
    // =========================
    @Override
    public void delete(Long id) {

        Resident resident = findById(id);

        boolean hasHealthRecords =
                healthRecordRepository.existsByResident_Id(id);

        boolean hasCareRequests =
                careRequestRepository.existsByResident_Id(id);

        if (hasHealthRecords || hasCareRequests) {
            throw new IllegalStateException(
                    "건강 기록 또는 돌봄 요청 이력이 있어 삭제할 수 없습니다.");
        }

        residentRepository.delete(resident);
    }

    // =========================
    // 중복 입주민 검증
    // =========================
    private void validateDuplicateResident(
            String name,
            LocalDate birthDate,
            Long excludeId) {

        boolean duplicate;

        if (excludeId == null) {

            duplicate =
                    residentRepository
                            .existsByNameIgnoreCaseAndBirthDate(
                                    name, birthDate);

        } else {

            duplicate =
                    residentRepository
                            .existsByNameIgnoreCaseAndBirthDateAndIdNot(
                                    name, birthDate, excludeId);
        }

        if (duplicate) {
            throw new IllegalStateException(
                    "동일한 이름과 생년월일을 가진 입주민이 이미 등록되어 있습니다.");
        }
    }

    // =========================
    // 입주민 데이터 검증
    // =========================
    private void validateResident(Resident resident) {

        if (resident == null
                || !StringUtils.hasText(resident.getName())) {

            throw new IllegalArgumentException(
                    "입주자 이름은 필수입니다.");
        }

        resident.setName(resident.getName().trim());

        LocalDate birthDate = resident.getBirthDate();

        if (birthDate == null) {
            throw new IllegalArgumentException(
                    "생년월일은 필수입니다.");
        }

        if (birthDate.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException(
                    "미래 날짜는 생년월일로 등록할 수 없습니다.");
        }

        // 성별 검증
        if (StringUtils.hasText(resident.getGender())) {

            resident.setGender(resident.getGender().trim());

            if (!GENDERS.contains(resident.getGender())) {
                throw new IllegalArgumentException(
                        "올바른 성별을 선택해 주세요.");
            }
        }

        // 케어 등급 검증
        if (StringUtils.hasText(resident.getCareLevel())) {

            resident.setCareLevel(
                    resident.getCareLevel().trim());

            if (!CARE_LEVELS.contains(resident.getCareLevel())) {
                throw new IllegalArgumentException(
                        "올바른 케어 등급을 선택해 주세요.");
            }
        }

        // 입주 상태 검증
        if (StringUtils.hasText(resident.getStatus())) {

            resident.setStatus(resident.getStatus().trim());

            if (!STATUSES.contains(resident.getStatus())) {
                throw new IllegalArgumentException(
                        "올바른 입주 상태를 입력해 주세요.");
            }
        }

        // 백엔드에서 만 나이 자동 계산
        int calculatedAge =
                Period.between(birthDate, LocalDate.now()).getYears();

        resident.setAge(calculatedAge);

        // 객실 번호 정리
        if (StringUtils.hasText(resident.getRoomNumber())) {
            resident.setRoomNumber(
                    resident.getRoomNumber().trim());
        }
    }
}
