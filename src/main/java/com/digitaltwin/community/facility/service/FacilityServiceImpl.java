package com.digitaltwin.community.facility.service;

import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.digitaltwin.community.facility.entity.FacilityEntity;
import com.digitaltwin.community.facility.repository.FacilityRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class FacilityServiceImpl implements FacilityService {

	private final FacilityRepository facilityRepository;

	private static final Set<String> ALLOWED_STATUSES = Set.of("정상 운영", "점검 중", "운영 중단");

	@Override
	public FacilityEntity save(FacilityEntity facility) {

		validateFacility(facility);

		if (facility.getId() != null) {
			throw new IllegalArgumentException("신규 등록에는 ID를 입력하지 마세요.");
		}

		return facilityRepository.save(facility);
	}

	@Override
	@Transactional(readOnly = true)
	public List<FacilityEntity> findAll() {
		return facilityRepository.findAll();
	}

	@Override
	@Transactional(readOnly = true)
	public FacilityEntity findById(Long id) {

		return facilityRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("시설을 찾을 수 없습니다."));
	}

	@Override
	@Transactional(readOnly = true)
	public List<FacilityEntity> searchByName(String name) {
		return facilityRepository.findByFacilityNameContainingIgnoreCase(name);
	}

	@Override
	@Transactional(readOnly = true)
	public List<FacilityEntity> findByFacilityType(String facilityType) {
		return facilityRepository.findByFacilityType(facilityType);
	}

	@Override
	@Transactional(readOnly = true)
	public List<FacilityEntity> findByFloor(Integer floor) {
		return facilityRepository.findByFloor(floor);
	}

	@Override
	@Transactional(readOnly = true)
	public List<FacilityEntity> findByStatus(String status) {
		return facilityRepository.findByStatus(status);
	}

	@Override
	public FacilityEntity update(Long id, FacilityEntity updatedFacility) {

		validateFacility(updatedFacility);

		FacilityEntity facility = findById(id);

		facility.setFacilityName(updatedFacility.getFacilityName());
		facility.setFacilityType(updatedFacility.getFacilityType());
		facility.setFloor(updatedFacility.getFloor());
		facility.setStatus(updatedFacility.getStatus());
		facility.setPositionX(updatedFacility.getPositionX());
		facility.setPositionY(updatedFacility.getPositionY());
		facility.setPositionZ(updatedFacility.getPositionZ());

		return facilityRepository.save(facility);
	}

	private void validateStatus(String status) {

		if (!StringUtils.hasText(status) || !ALLOWED_STATUSES.contains(status.trim())) {

			throw new IllegalArgumentException("잘못된 시설 운영 상태입니다.");
		}
	}

	@Override
	public FacilityEntity updateStatus(Long id, String status) {

		validateStatus(status);

		FacilityEntity facility = findById(id);
		facility.setStatus(status.trim());

		return facilityRepository.save(facility);
	}

	private void validateFacility(FacilityEntity facility) {

		if (facility == null || !StringUtils.hasText(facility.getFacilityName())
				|| !StringUtils.hasText(facility.getFacilityType()) || !StringUtils.hasText(facility.getStatus())) {

			throw new IllegalArgumentException("시설명, 시설 종류, 운영 상태는 필수입니다.");
		}

		if (facility.getFloor() == null || facility.getFloor() < 1 || facility.getFloor() > 5) {

			throw new IllegalArgumentException("시설 층은 1층부터 5층까지 입력해야 합니다.");
		}

		if (!ALLOWED_STATUSES.contains(facility.getStatus().trim())) {
			throw new IllegalArgumentException("잘못된 시설 운영 상태입니다.");
		}

		if (facility.getPositionX() == null || facility.getPositionY() == null || facility.getPositionZ() == null
				|| !Double.isFinite(facility.getPositionX()) || !Double.isFinite(facility.getPositionY())
				|| !Double.isFinite(facility.getPositionZ())) {

			throw new IllegalArgumentException("시설 공간 좌표는 유효한 숫자로 입력해야 합니다.");
		}

		facility.setFacilityName(facility.getFacilityName().trim());
		facility.setFacilityType(facility.getFacilityType().trim());
		facility.setStatus(facility.getStatus().trim());
	}

	@Override
	public void delete(Long id) {
		FacilityEntity facility  = facilityRepository.findById(id).orElseThrow(()-> new IllegalArgumentException("시설을 찾을 수 없습니다."));
		facilityRepository.delete(facility);
	}
}
