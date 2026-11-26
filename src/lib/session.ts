export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  [key: string]: unknown;
}

export const clearAuthStorage = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
};
