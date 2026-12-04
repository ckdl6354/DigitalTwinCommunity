import api from "./axiosInstance";

export interface AuthResponse {
  authenticated: boolean;
  message: string;
  username: string | null;
  role: string | null;
}

export interface SignupResponse {
  registered: boolean;
  message: string;
  username: string | null;
}

// CSRF 토큰 발급
export const initializeCsrf = async (): Promise<void> => {
  await api.get("/auth/csrf");
};

// 관리자 로그인
export const loginAdmin = async (
  username: string,
  password: string
): Promise<AuthResponse> => {
  await initializeCsrf();

  const response = await api.post<AuthResponse>("/auth/login", {
    username,
    password,
  });

  return response.data;
};

// 운영자 회원가입
export const signupAdmin = async (
  username: string,
  password: string,
  passwordConfirm: string,
  signupKey: string
): Promise<SignupResponse> => {
  await initializeCsrf();

  const response = await api.post<SignupResponse>("/auth/signup", {
    username,
    password,
    passwordConfirm,
    signupKey,
  });

  return response.data;
};

// 로그인 상태 확인
export const getCurrentAdmin = async (): Promise<AuthResponse> => {
  const response = await api.get<AuthResponse>("/auth/me");

  return response.data;
};

// 로그아웃
export const logoutAdmin = async (): Promise<AuthResponse> => {
  await initializeCsrf();

  const response = await api.post<AuthResponse>("/auth/logout");

  return response.data;
};