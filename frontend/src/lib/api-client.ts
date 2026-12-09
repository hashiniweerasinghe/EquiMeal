import { env } from "@/lib/env";
import type { ApiErrorResponse } from "@/types/api";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code = "REQUEST_FAILED",
    fieldErrors: Record<string, string> = {}
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeoutMs?: number;
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${env.apiBaseUrl}${normalizedPath}`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, timeoutMs = env.apiTimeoutMs, ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(buildUrl(path), {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      let errorPayload: Partial<ApiErrorResponse> | null = null;
      try {
        errorPayload = (await response.json()) as Partial<ApiErrorResponse>;
      } catch {
        errorPayload = null;
      }

      throw new ApiClientError(
        errorPayload?.message ?? `Request failed with status ${response.status}`,
        response.status,
        errorPayload?.code ?? "HTTP_ERROR",
        errorPayload?.fieldErrors ?? {}
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiClientError(
        "Request timed out while contacting the backend API.",
        408,
        "TIMEOUT"
      );
    }
    throw new ApiClientError(
      "Unable to reach the EquiMeal backend server. Please verify the backend is running.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timer);
  }
}
