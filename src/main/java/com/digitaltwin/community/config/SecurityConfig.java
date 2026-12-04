package com.digitaltwin.community.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

import com.digitaltwin.community.admin.service.AdminUserDetailsService;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final AdminUserDetailsService adminUserDetailsService;
    private final PasswordEncoder passwordEncoder;

    // 관리자 인증 처리
    @Bean
    public AuthenticationManager authenticationManager() {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider();

        provider.setUserDetailsService(adminUserDetailsService);
        provider.setPasswordEncoder(passwordEncoder);

        return new ProviderManager(provider);
    }

    // 로그인 상태를 HTTP 세션에 저장
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    // 보안 필터 설정
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository)
            throws Exception {

        http
            // CSRF 보호
            .csrf()
                .csrfTokenRepository(
                    CookieCsrfTokenRepository.withHttpOnlyFalse()
                )
            .and()

            // 로그인 인증 정보를 세션에 저장
            .securityContext()
                .securityContextRepository(securityContextRepository)
            .and()

            // 세션 기반 인증
            .sessionManagement()
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
            .and()

            // API 접근 권한
            .authorizeRequests()
                .antMatchers(
                    "/api/auth/csrf",
                    "/api/auth/login",
                    "/api/auth/signup",
                    "/api/auth/me"
                ).permitAll()
                .anyRequest().authenticated()
            .and()

            // 인증되지 않은 API 요청은 401 반환
            .exceptionHandling()
                .authenticationEntryPoint(
                    (request, response, exception) ->
                        response.sendError(401)
                )
            .and()

            // 기본 로그인 화면 및 HTTP Basic 비활성화
            .formLogin().disable()
            .httpBasic().disable()
            .logout().disable();

        return http.build();
    }
}