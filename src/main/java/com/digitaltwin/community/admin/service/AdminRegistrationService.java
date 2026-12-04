package com.digitaltwin.community.admin.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;


import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.digitaltwin.community.admin.dto.SignupRequest;
import com.digitaltwin.community.admin.entity.AdminUser;
import com.digitaltwin.community.admin.repository.AdminUserRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class AdminRegistrationService {
	
	private final AdminUserRepository adminUserRepository;
	private final PasswordEncoder passwordEncoder;

	@Value("${app.admin.signup-key:}")
	private String configuredSignupKey;
	
	@Transactional
	public void register(SignupRequest request) {
		if(configuredSignupKey == null || configuredSignupKey.trim().isEmpty()) {
			throw new IllegalStateException("회원가입 초대 코드가 설정되지 않았습니다.");
		}
	boolean validKey = MessageDigest.isEqual(configuredSignupKey.getBytes(StandardCharsets.UTF_8),request.getSignupKey().getBytes(StandardCharsets.UTF_8));

	if(!validKey) {
		throw new SecurityException("유효하지 않은 초대 코드입니다.");
	}
	if(!request.getPassword().equals(request.getPasswordConfirm())) {
		throw new IllegalArgumentException("비밀번호가 일치하지 않습니다.");
	}
	String username = request.getUsername().trim();
	
	if(request.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
		throw new IllegalArgumentException("비밀번호는 UTF-8기준 72바이트 이내로 입력해주세요.");
	}
	
	if(adminUserRepository.existsByUsername(username)) {
		throw new IllegalArgumentException("이미 사용중인 아이디입니다.");
	}
	AdminUser adminuser = new AdminUser(username,passwordEncoder.encode(request.getPassword()),"ROLE_STAFF");
	
	try {
		adminUserRepository.saveAndFlush(adminuser);
		
	}catch(DataIntegrityViolationException e) {
		throw new IllegalArgumentException("이미 사용 중인 아이디입니다.");
	}
	
	
	
	
	
	
	
	
	}
}
