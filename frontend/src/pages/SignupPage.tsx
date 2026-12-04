import { useState } from "react";
import type { FormEvent } from "react";

import { signupAdmin } from "../api/authApi";
import { getApiErrorMessage } from "../api/axiosInstance";

import "./LoginPage.css";

interface SignupPageProps {
  onBackToLogin: () => void;
  onSignupSuccess: (username: string) => void;
}

function SignupPage({
  onBackToLogin,
  onSignupSuccess,
}: SignupPageProps) {

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [signupKey, setSignupKey] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !username.trim() ||
      !password ||
      !passwordConfirm ||
      !signupKey
    ) {
      setError("모든 항목을 입력해주세요.");
      return;
    }

    if (password.length < 4 || password.length > 12) {
      setError("비밀번호는 4~12자로 입력해주세요.");
      return;
    }

    if (
      new TextEncoder().encode(password).length > 72
    ) {
      setError("비밀번호는 UTF-8 기준 72바이트 이내로 입력해주세요.");
      return;
    }

    if (password !== passwordConfirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await signupAdmin(
        username.trim(),
        password,
        passwordConfirm,
        signupKey
      );

      if (!result.registered) {
        setError(result.message || "회원가입에 실패했습니다.");
        return;
      }

      onSignupSuccess(result.username ?? username.trim());

    } catch (error) {
      const responseMessage =
        typeof error === "object" &&
        error !== null &&
        "response" in error
          ? (
              error as {
                response?: {
                  data?: { message?: string };
                };
              }
            ).response?.data?.message
          : undefined;

      setError(
        responseMessage ||
        getApiErrorMessage(error, "회원가입 중 오류가 발생했습니다.")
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
          <span>STAFF REGISTRATION</span>
          <h1>운영자 회원가입</h1>
          <p>
            실버타운 운영 시스템 사용을 위한
            계정을 생성합니다.
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="login-field">
            <label htmlFor="signup-username">
              아이디
            </label>

            <input
              id="signup-username"
              type="text"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              placeholder="영문 및 숫자 3~12자"
              autoComplete="username"
              maxLength={12}
              disabled={loading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="signup-password">
              비밀번호
            </label>

            <input
              id="signup-password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="4~12자 입력"
              autoComplete="new-password"
              maxLength={12}
              disabled={loading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="signup-password-confirm">
              비밀번호 확인
            </label>

            <input
              id="signup-password-confirm"
              type="password"
              value={passwordConfirm}
              onChange={(event) =>
                setPasswordConfirm(event.target.value)
              }
              placeholder="비밀번호 다시 입력"
              autoComplete="new-password"
              maxLength={12}
              disabled={loading}
            />
          </div>

          <div className="login-field">
            <label htmlFor="signup-key">
              초대 코드
            </label>

            <input
              id="signup-key"
              type="password"
              value={signupKey}
              onChange={(event) =>
                setSignupKey(event.target.value)
              }
              placeholder="관리자에게 전달받은 초대 코드"
              autoComplete="off"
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
            {loading ? "가입 처리 중..." : "회원가입"}
          </button>

          <button
            className="login-secondary"
            type="button"
            onClick={onBackToLogin}
            disabled={loading}
          >
            로그인 화면으로 돌아가기
          </button>

        </form>

        <div className="login-footer">
          <span>STAFF REGISTRATION</span>
          <span>© SILVER LIFE</span>
        </div>

      </section>
    </div>
  );
}

export default SignupPage;