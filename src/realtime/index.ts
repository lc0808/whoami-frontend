import { io } from "socket.io-client";
import {
  PROTOCOL_VERSION,
  type Ack,
  type ErrorCode,
  type GameMode,
  type PresetCategory,
  type SessionData,
} from "../protocol/contract";
import { SOCKET_URL } from "../utils/constants";
import { createConnection } from "./connection";
import { createSessionStore } from "./session";
import { store } from "./store";

export const sessions = createSessionStore(window.localStorage);

/** Socket único do app; o `auth` é lido a cada (re)conexão, com o token atual. */
export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ["websocket", "polling"],
  reconnectionDelay: 500,
  reconnectionDelayMax: 5000,
  timeout: 10000,
  auth: (cb) =>
    cb({
      protocolVersion: PROTOCOL_VERSION,
      sessionToken: sessions.get()?.sessionToken,
    }),
});

export const connection = createConnection({
  socket,
  store,
  sessions,
  env: window,
  document,
});

export type ClientErrorCode = ErrorCode | "TIMEOUT" | "OFFLINE";
export type ClientAck<T> = { ok: true; data: T } | { ok: false; code: ClientErrorCode };

/** Espera o socket conectar (ex.: logo após voltar ao app), até o limite. */
function waitForConnection(timeoutMs: number): Promise<boolean> {
  if (socket.connected) return Promise.resolve(true);
  return new Promise((resolve) => {
    const onConnect = () => {
      clearTimeout(timer);
      resolve(true);
    };
    const timer = setTimeout(() => {
      socket.off("connect", onConnect);
      resolve(false);
    }, timeoutMs);
    socket.once("connect", onConnect);
  });
}

/** Emite com ack e timeout, aguardando a reconexão se preciso; nunca rejeita. */
async function emit<T>(event: string, payload: unknown = {}): Promise<ClientAck<T>> {
  if (!(await waitForConnection(6000))) return { ok: false, code: "OFFLINE" };
  try {
    return (await socket.timeout(8000).emitWithAck(event, payload)) as Ack<T>;
  } catch {
    return { ok: false, code: "TIMEOUT" };
  }
}

/** Cria/entra e guarda a sessão devolvida pelo servidor. */
async function enter(
  event: "room:create" | "room:join",
  payload: unknown
): Promise<ClientAck<SessionData>> {
  const ack = await emit<SessionData>(event, payload);
  if (ack.ok) connection.remember(ack.data);
  return ack;
}

export const actions = {
  createRoom: (name: string, gameMode: GameMode, presetCategory?: PresetCategory) =>
    enter("room:create", { name, gameMode, presetCategory }),
  joinRoom: (roomId: string, name: string) => enter("room:join", { roomId, name }),
  async leave() {
    const ack = await emit("room:leave");
    connection.forget("left");
    return ack;
  },
  kick: (playerId: string) => emit("room:kick", { playerId }),
  start: () => emit("game:start"),
  assign: (character: string) => emit("game:assign", { character }),
  endRound: () => emit("round:end"),
  newRound: () => emit("round:new"),
};

export { store, useGameStore } from "./store";
