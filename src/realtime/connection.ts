import type { RoomView, SessionEndReason } from "../protocol/contract";
import type { Store } from "./store";
import type { SessionStore } from "./session";

/** O que a conexão usa do socket (facilita testar com um socket falso). */
export interface RealtimeSocket {
  connected: boolean;
  on(event: string, handler: (...args: never[]) => void): unknown;
  connect(): unknown;
  disconnect(): unknown;
  timeout(ms: number): {
    emitWithAck(event: string, payload: unknown): Promise<unknown>;
  };
}

interface DocumentLike extends EventTarget {
  visibilityState: string;
}

export interface ConnectionDeps {
  socket: RealtimeSocket;
  store: Store;
  sessions: SessionStore;
  env: EventTarget;
  document: DocumentLike;
  probeTimeoutMs?: number;
}

/**
 * Único lugar que reage à conexão: aplica snapshots, traduz respostas definitivas do
 * servidor e reconecta na hora quando o app volta ao primeiro plano ou à rede.
 */
export function createConnection(deps: ConnectionDeps) {
  const { socket, store, sessions, env, document } = deps;
  const probeTimeoutMs = deps.probeTimeoutMs ?? 3000;
  let probing = false;

  const isTerminal = () => {
    const { status } = store.get();
    return status === "replaced" || status === "outdated";
  };

  const endSession = (reason: SessionEndReason | "lost") => {
    sessions.clear();
    store.set({ room: null, ended: reason });
  };

  const applySnapshot = (view: RoomView) => {
    const current = store.get().room;
    if (current && current.id === view.id && view.stateVersion < current.stateVersion) {
      return;
    }
    store.set({ room: view, ended: null });
  };

  const probe = async () => {
    if (probing) return;
    probing = true;
    try {
      await socket.timeout(probeTimeoutMs).emitWithAck("sys:probe", {});
    } catch {
      socket.disconnect();
      store.set({ status: "reconnecting" });
      socket.connect();
    } finally {
      probing = false;
    }
  };

  const resume = () => {
    if (document.visibilityState === "hidden" || isTerminal()) return;
    if (socket.connected) {
      void probe();
    } else {
      store.set({ status: "reconnecting" });
      socket.connect();
    }
  };

  return {
    /** Registra os ouvintes e abre a conexão. Chamar uma vez no boot do app. */
    start() {
      socket.on("connect", () => store.set({ status: "connected", everConnected: true }));

      socket.on("disconnect", () => {
        if (!isTerminal()) store.set({ status: "reconnecting" });
      });

      socket.on("connect_error", (err: Error & { data?: { code?: string } }) => {
        const code = err?.data?.code;
        if (code === "PROTOCOL_MISMATCH") {
          store.set({ status: "outdated" });
        } else if (code === "INVALID_SESSION") {
          endSession("lost");
          socket.connect();
        } else {
          store.set({ status: "reconnecting" });
        }
      });

      socket.on("room:snapshot", applySnapshot);
      socket.on("session:ended", (payload: { reason: SessionEndReason }) =>
        endSession(payload.reason)
      );
      socket.on("session:replaced", () => store.set({ status: "replaced" }));

      document.addEventListener("visibilitychange", resume);
      env.addEventListener("pageshow", resume);
      env.addEventListener("online", resume);
      env.addEventListener("focus", resume);

      socket.connect();
    },

    /** Retoma a conexão depois de "aberto em outra aba". */
    reclaim() {
      store.set({ status: "reconnecting" });
      socket.connect();
    },

    /** Encerra a sessão local (saída voluntária confirmada pelo servidor). */
    forget(reason: SessionEndReason = "left") {
      endSession(reason);
    },

    /** Guarda a sessão recebida no ack de criar/entrar. */
    remember: sessions.save,
  };
}

export type Connection = ReturnType<typeof createConnection>;
