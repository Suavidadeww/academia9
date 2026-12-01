/**
 * Cliente mínimo para as Cloudflare Pages Functions (rotas /api/*).
 * Centraliza tratamento de erros e o formato JSON; as Functions sempre
 * validam do lado do servidor — o navegador nunca é fonte de verdade.
 */

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiRequestError("Não foi possível conectar ao backend.", 0);
  }

  if (!response.ok) {
    throw new ApiRequestError(
      `A API respondeu com status ${response.status}.`,
      response.status,
    );
  }

  return (await response.json()) as T;
}
