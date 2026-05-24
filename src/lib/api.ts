import axios from "axios";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("scoutiq_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(error: unknown): string {
  if (!error) return "Something went wrong";

  const axiosError = error as { response?: { data?: { detail?: unknown; message?: unknown } } };
  const detail = axiosError?.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail
      .map((d: { msg?: string; loc?: (string | number)[] }) =>
        `${d.loc?.slice(-1)[0] ?? "field"}: ${d.msg ?? "invalid"}`)
      .join(", ");
  }

  const message = axiosError?.response?.data?.message;
  if (typeof message === "string") return message;

  if (typeof error === "string") return error;
  if (error instanceof Error && error.message) return error.message;

  return "Something went wrong";
}
