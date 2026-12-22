import type { SessionData } from "../protocol/contract";

const KEY = "whoami:session";

export interface SessionStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Sessão persistida em `localStorage`, para sobreviver ao navegador do celular
 * descartar a aba. Quem decide se ela ainda vale é o servidor.
 */
export function createSessionStore(storage: SessionStorageLike) {
  return {
    get(): SessionData | null {
      try {
        const raw = storage.getItem(KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<SessionData>;
        if (!parsed.sessionToken || !parsed.roomId || !parsed.playerId) {
          return null;
        }
        return parsed as SessionData;
      } catch {
        return null;
      }
    },
    save(session: SessionData) {
      try {
        storage.setItem(KEY, JSON.stringify(session));
      } catch {
        /* armazenamento indisponível (modo privado): segue só em memória do socket */
      }
    },
    clear() {
      try {
        storage.removeItem(KEY);
      } catch {
        /* idem */
      }
    },
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;
