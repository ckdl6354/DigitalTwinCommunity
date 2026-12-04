
import axios from "axios";

const api = axios.create({
  // 백엔드 API 기본 주소
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",

  // 요청 제한 시간
  timeout: 10000,

  // 세션 쿠키 전달
  withCredentials: true,

  // CSRF 토큰 자동 전달
  withXSRFToken: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",

  headers: {
    "Content-Type": "application/json",
  },
});

// 백엔드 오류 응답 타입
export interface ApiErrorResponse {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
}

// 공통 API 오류 메시지 추출
export const getApiErrorMessage = (
  error: unknown,
  fallback = "요청 처리 중 오류가 발생했습니다."
): string => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;

    // 백엔드에서 전달한 오류 메시지 우선 사용
    if (
      typeof serverMessage === "string" &&
      serverMessage.trim()
    ) {
      return serverMessage;
    }

    // HTTP 상태 코드별 안내
    switch (status) {
      case 400:
        return "입력한 정보를 확인해 주세요.";

      case 404:
        return "요청한 데이터를 찾을 수 없습니다.";

      case 409:
        return "기존 데이터와 충돌했습니다.";

      case 500:
        return "서버 내부 오류가 발생했습니다.";

      default:
        if (error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT") {
          return "서버 응답 시간이 초과되었습니다.";
        }

        if (!error.response) {
          return "백엔드 서버에 연결할 수 없습니다.";
        }

        return fallback;
    }
  }

  return fallback;
};

// API 응답 오류 공통 처리
api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (axios.isAxiosError<ApiErrorResponse>(error)) {
      const status = error.response?.status;
      const message =
        error.response?.data?.message || error.message;

      console.error("[API 통신 오류]", {
        status,
        message,
        url: error.config?.url,
      });
    } else {
      console.error("[예상하지 못한 오류]", error);
    }

    return Promise.reject(error);
  }
);

export default api;
