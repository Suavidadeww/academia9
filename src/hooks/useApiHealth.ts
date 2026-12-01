import { useEffect, useState } from "react";
import { fetchHealth } from "@/services/api/health";

export type ApiHealthStatus = "checking" | "online" | "offline";

/**
 * Verifica o status real do backend (/api/health nas Cloudflare Pages
 * Functions). Em desenvolvimento local sem Functions, o resultado honesto
 * é "offline" — o endpoint passa a responder após o deploy ou com
 * `npx wrangler pages dev dist`.
 */
export function useApiHealth(): ApiHealthStatus {
  const [status, setStatus] = useState<ApiHealthStatus>("checking");

  useEffect(() => {
    let ativo = true;
    fetchHealth()
      .then(() => {
        if (ativo) setStatus("online");
      })
      .catch(() => {
        if (ativo) setStatus("offline");
      });
    return () => {
      ativo = false;
    };
  }, []);

  return status;
}
