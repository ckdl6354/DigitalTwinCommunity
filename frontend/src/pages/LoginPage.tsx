import { useState } from "react";
import type { FormEvent } from "react";

import { loginAdmin } from "../api/authApi";
import { getApiErrorMessage } from "../api/axiosInstance";

import "./LoginPage.css";

interface LoginPageProps {
  onLoginSuccess: (username: string) => void;
  onOpenSignup: () => void;
  successMessage?: string;
}

function LoginPage({
  onLoginSuccess,
  onOpenSignup,
  successMessage,
}: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!username.trim() || !password) {
      setError("아이디와 비밀번호를 입력해 주세요.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await loginAdmin(
        username.trim(),
        password
      );

      if (!result.authenticated || !result.username) {
        setError(result.message || "로그인에 실패했습니다.");
        return;
      }

      onLoginSuccess(result.username);

    } catch (error) {
      setError(
        getApiErrorMessage(
          error,
          "아이디 또는 비밀번호를 확인해 주세요."
        )
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-background-shape shape-one" />
      <div className="login-background-shape shape-two" />

      <section className="login-card">

        <div className="login-brand">
          <div className="login-logo">S</div>

          <div>
            <strong>SILVER LIFE</strong>
            <span>DIGITAL TWIN PLATFORM</span>
          </div>
        </div>

        <div className="login-heading">
          <span>ADMIN ACCESS</span>
          <h1>관리자 로그인</h1>
          <p>
            실버타운 통합 운영 시스템에
            로그인해 주세요.
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="login-field">
            <label htmlFor="username">아이디</label>

            <input
              id="username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="관리자 아이디 입력"
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">비밀번호</label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="비밀번호 입력"
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "로그인 중..." : "로그인"}
          </button>
          {successMessage && (
            <p className="login-success" role="status">
                {successMessage}
            </p>
            )}

            <button
            type="button"
            className="login-secondary"
            onClick={onOpenSignup}
            disabled={loading}
            >
            운영자 회원가입
            </button>

        </form>

        <div className="login-footer">
          <span>SECURE ADMIN ACCESS</span>
          <span>© SILVER LIFE</span>
        </div>

      </section>
    </div>
  );
}

export default LoginPage;