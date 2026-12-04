package com.digitaltwin.community.admin.controller;

import java.util.HashMap;
import java.util.Map;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import javax.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.digitaltwin.community.admin.dto.AuthResponse;
import com.digitaltwin.community.admin.dto.LoginRequest;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    // CSRF 토큰 발급
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {

        Map<String, String> result = new HashMap<>();

        result.put("token", csrfToken.getToken());
        result.put("headerName", csrfToken.getHeaderName());

        return result;
    }

    // 로그인
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest loginRequest,
            HttpServletRequest request,
            HttpServletResponse response) {

        try {

            Authentication authentication =
                    authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                            loginRequest.getUsername(),
                            loginRequest.getPassword()
                        )
                    );

            // 기존 세션 ID 변경
            HttpSession session = request.getSession(false);

            if (session != null) {
                request.changeSessionId();
            }

            // 인증 정보 생성 및 세션 저장
            SecurityContext context =
                    SecurityContextHolder.createEmptyContext();

            context.setAuthentication(authentication);

            SecurityContextHolder.setContext(context);

            securityContextRepository.saveContext(
                    context, request, response
            );

            UserDetails user =
                    (UserDetails) authentication.getPrincipal();

            return ResponseEntity.ok(
                    new AuthResponse(
                        true,
                        "로그인되었습니다.",
                        user.getUsername(),
                        "ROLE_ADMIN"
                    )
            );

        } catch (AuthenticationException e) {

            SecurityContextHolder.clearContext();

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(new AuthResponse(
                        false,
                        "아이디 또는 비밀번호를 확인해주세요.",
                        null,
                        null
                    ));
        }
    }

    // 로그인 상태 확인
    @GetMapping("/me")
    public ResponseEntity<AuthResponse> me() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof
                    org.springframework.security.authentication.AnonymousAuthenticationToken) {

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body(new AuthResponse(
                        false,
                        "로그인이 필요합니다.",
                        null,
                        null
                    ));
        }

        return ResponseEntity.ok(
                new AuthResponse(
                    true,
                    "로그인 상태입니다.",
                    authentication.getName(),
                    "ROLE_ADMIN"
                )
        );
    }

    // 로그아웃
    @PostMapping("/logout")
    public ResponseEntity<AuthResponse> logout(
            HttpServletRequest request,
            HttpServletResponse response) {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        new SecurityContextLogoutHandler()
                .logout(request, response, authentication);

        return ResponseEntity.ok(
                new AuthResponse(
                    false,
                    "로그아웃되었습니다.",
                    null,
                    null
                )
        );
    }
}