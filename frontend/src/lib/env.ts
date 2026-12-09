const DEFAULT_API_BASE_URL = "http://localhost:8080/api/v1";
const DEFAULT_TIMEOUT_MS = 10000;

export const env = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "EquiMeal",
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/+$/, ""),
  apiTimeoutMs: (() => {
    const parsed = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
  })(),
};
