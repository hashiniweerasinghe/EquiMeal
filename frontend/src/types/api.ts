export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string>;
}

export interface HealthResponse {
  application: string;
  tagline: string;
  phase: string;
  status: string;
  database: string;
  timestamp: string;
}
