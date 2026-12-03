
package com.digitaltwin.community.resident.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.digitaltwin.community.resident.entity.Resident;

public interface ResidentRepository extends JpaRepository<Resident, Long> {

    // 객실에 배정된 입주자 조회
    @Query("SELECT r FROM Resident r LEFT JOIN r.room rm " +
           "WHERE (rm.id = :roomId OR (rm IS NULL AND r.roomNumber = :roomNumber)) " +
           "AND (r.status IS NULL OR r.status <> '퇴소')")
    List<Resident> findOccupantsByRoom(
            @Param("roomId") Long roomId,
            @Param("roomNumber") String roomNumber);

    // 실제 입주 인원 계산 (퇴소자 제외)
    @Query("SELECT COUNT(r) FROM Resident r LEFT JOIN r.room rm " +
           "WHERE (rm.id = :roomId OR (rm IS NULL AND r.roomNumber = :roomNumber)) " +
           "AND (r.status IS NULL OR r.status <> '퇴소')")
    long countOccupantsByRoom(
            @Param("roomId") Long roomId,
            @Param("roomNumber") String roomNumber);

    // 이름으로 검색
    List<Resident> findByNameContainingIgnoreCase(String name);

    // 상태별 조회
    List<Resident> findByStatus(String status);

    // 이름으로 페이징 검색
    Page<Resident> findByNameContainingIgnoreCase(
            String name, Pageable pageable);

    // 상태별 페이징 조회
    Page<Resident> findByStatus(
            String status, Pageable pageable);

    // 특정 객실에 배정된 입주자 조회
    List<Resident> findByRoom_Id(Long roomId);

    // 객실의 현재 입주 인원 계산
    long countByRoom_Id(Long roomId);

    // 이름과 생년월일이 같은 입주민 존재 여부
    boolean existsByNameIgnoreCaseAndBirthDate(
            String name, LocalDate birthDate);

    // 수정 대상 본인을 제외하고 중복 입주민 검색
    boolean existsByNameIgnoreCaseAndBirthDateAndIdNot(
            String name, LocalDate birthDate, Long id);
}
