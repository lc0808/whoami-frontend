import type { ConnectionStatus } from "./store";

export type ConnectionNotice = "waking" | "reconnecting" | "replaced" | "outdated";

export const NOTICE_DELAY_MS: Record<ConnectionNotice, number> = {
  waking: 3000,
  reconnecting: 1200,
  replaced: 0,
  outdated: 0,
};

interface NoticeInput {
  status: ConnectionStatus;
  everConnected: boolean;
  inRoom: boolean;
  online: boolean;
}

/** Escolhe o aviso de conexão; `waking` é a primeira conexão pendente com internet (servidor em repouso). */
export function connectionNotice(input: NoticeInput): ConnectionNotice | null {
  const { status, everConnected, inRoom, online } = input;
  if (status === "connected") return null;
  if (status === "replaced" || status === "outdated") return status;
  if (!everConnected && online) return "waking";
  return inRoom ? "reconnecting" : null;
}
