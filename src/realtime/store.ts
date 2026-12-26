import { useSyncExternalStore } from "react";
import type { RoomView, SessionEndReason } from "../protocol/contract";

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "replaced"
  | "outdated";

export interface GameState {
  status: ConnectionStatus;
  /** Se o socket já conectou alguma vez desde que o app abriu. */
  everConnected: boolean;
  room: RoomView | null;
  /** Motivo do fim da última sessão, para a UI avisar e voltar à Home. */
  ended: SessionEndReason | "lost" | null;
}

type Listener = () => void;

/** Store mínimo (sem dependência) alimentado só pela camada de conexão. */
export function createStore(initial: GameState) {
  let state = initial;
  const listeners = new Set<Listener>();

  return {
    get: () => state,
    set(patch: Partial<GameState>) {
      state = { ...state, ...patch };
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type Store = ReturnType<typeof createStore>;

export const store = createStore({
  status: "connecting",
  everConnected: false,
  room: null,
  ended: null,
});

/** Lê uma fatia do estado do jogo e re-renderiza quando ela muda. */
export function useGameStore<T>(selector: (state: GameState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()));
}
