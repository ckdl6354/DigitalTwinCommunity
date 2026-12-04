package com.digitaltwin.community.admin.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.digitaltwin.community.admin.entity.AdminUser;
import com.digitaltwin.community.admin.repository.AdminUserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class AdminAccountInitializer implements ApplicationRunner {

    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.username:}")
    private String username;

    @Value("${app.admin.password:}")
    private String password;

    @Override
    public void run(ApplicationArguments args) {

        // 관리자 계정 환경변수가 없으면 생성하지 않음
        if (username == null || username.trim().isEmpty()
                || password == null || password.trim().isEmpty()) {

            log.warn("관리자 계정 환경변수가 설정되지 않았습니다.");
            return;
        }

        if (password.length() < 6) {
            throw new IllegalStateException(
                    "관리자 비밀번호는 6자 이상으로 설정해야 합니다.");
        }

        // 기존 계정이 있으면 중복 생성하지 않음
        if (adminUserRepository.findByUsername(username).isPresent()) {
            log.info("관리자 계정이 이미 존재합니다.");
            return;
        }

        // BCrypt 암호화 후 저장
        AdminUser admin = new AdminUser(
                username,
                passwordEncoder.encode(password)
        );

        adminUserRepository.save(admin);

        log.info("관리자 계정이 생성되었습니다.");
    }
}