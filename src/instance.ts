import axios, { type AxiosError } from "axios";
import { handleChangeLoader } from "./store/slices/loaderSlice.js";
import { Store } from "./store/Store.js";
import { clearAuthStorage, type AuthSession } from "./lib/session";

declare module "axios" {
  interface AxiosRequestConfig {
    skipGlobalLoader?: boolean;
  }
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "https://kashly.runasp.net",
});

let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) {
    throw new Error("No refresh token is available");
  }

  if (!refreshPromise) {
    refreshPromise = axios
      .post<AuthSession>(
        `${instance.defaults.baseURL}/api/Account/ValidateRefreshToken`,
        null,
        { params: { refreshToken } },
      )
      .then(({ data }) => {
        if (!data.accessToken || !data.refreshToken) {
          throw new Error("Refresh response did not contain both tokens");
        }
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken);
        localStorage.setItem("user", JSON.stringify(data));
        return data.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

const logResponseError = (error: AxiosError) => {
  const status = error.response?.status;
  const data = error.response?.data;
  const message =
    data && typeof data === "object" && "message" in data
      ? String(data.message)
      : error.message;

  if (status === 400) {
    console.error("Bad Request:", message);
  } else if (status === 401) {
    console.warn("Unauthorized — redirecting to login.");
  } else if (status === 403) {
    console.warn("Forbidden — you don’t have access.");
  } else if (status === 404) {
    console.error("Not Found:", message || "Resource not found.");
  } else if (status !== undefined && status >= 500) {
    console.error("Server error:", message || "Internal Server Error");
  } else {
    console.error("Unhandled error:", error.message);
  }
};

instance.interceptors.request.use(
  (config) => {
    if (!config.skipGlobalLoader) Store.dispatch(handleChangeLoader(true));
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      !error.config?.skipGlobalLoader
    ) {
      Store.dispatch(handleChangeLoader(false));
    }
    return Promise.reject(error);
  },
);

instance.interceptors.response.use(
  (response) => {
    if (!response.config.skipGlobalLoader) Store.dispatch(handleChangeLoader(false));
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config;
    if (!config?.skipGlobalLoader) Store.dispatch(handleChangeLoader(false));

    if (error.response?.status === 401) {
      if (!config || config._retry) {
        clearAuthStorage();
        window.location.assign("/login");
      } else {
        config._retry = true;
        try {
          const accessToken = await refreshAccessToken();
          config.headers.Authorization = `Bearer ${accessToken}`;
          return instance(config);
        } catch (refreshError) {
          console.error("Token refresh failed:", refreshError);
          clearAuthStorage();
          window.location.assign("/login");
        }
      }
    }

    logResponseError(error);
    return Promise.reject(error);
  },
);

export default instance;
