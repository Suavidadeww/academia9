import { apiRequest } from "./client";

export interface HealthResponse {
  status: string;
  service: string;
  time: string;
}

/** GET /api/health — verificação de disponibilidade do backend. */
export function fetchHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/api/health");
}
