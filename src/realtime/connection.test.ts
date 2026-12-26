import { beforeEach, describe, expect, it, vi } from "vitest";
import { createConnection, type RealtimeSocket } from "./connection";
import { createStore, type Store } from "./store";
import { createSessionStore, type SessionStore } from "./session";
import type { RoomView } from "../protocol/contract";

type Handler = (...args: unknown[]) => void;

class FakeSocket implements RealtimeSocket {
  connected = false;
  handlers = new Map<string, Handler[]>();
  connect = vi.fn(() => {
    this.connectCalls += 1;
  });
  disconnect = vi.fn(() => {
    this.connected = false;
  });
  connectCalls = 0;
  probeResult: "ok" | "timeout" = "ok";

  on(event: string, handler: (...args: never[]) => void) {
    this.handlers.set(event, [
      ...(this.handlers.get(event) ?? []),
      handler as unknown as Handler,
    ]);
  }

  timeout() {
    return {
      emitWithAck: async () => {
        if (this.probeResult === "timeout") throw new Error("timeout");
        return { ok: true, data: { serverNow: 0 } };
      },
    };
  }

  fire(event: string, ...args: unknown[]) {
    for (const handler of this.handlers.get(event) ?? []) handler(...args);
  }
}

class FakeEnv extends EventTarget {
  visibilityState: "visible" | "hidden" = "visible";
}

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

function view(partial: Partial<RoomView> = {}): RoomView {
  return {
    stateVersion: 1,
    serverNow: 0,
    id: "ABC123",
    ownerId: "p1",
    youId: "p1",
    gameMode: "preset",
    gameState: "waiting",
    currentRound: 1,
    players: [],
    assignedCount: 0,
    ...partial,
  };
}

let socket: FakeSocket;
let env: FakeEnv;
let store: Store;
let sessions: SessionStore;

beforeEach(() => {
  socket = new FakeSocket();
  env = new FakeEnv();
  store = createStore({ status: "connecting", everConnected: false, room: null, ended: null });
  sessions = createSessionStore(memoryStorage());
  createConnection({ socket, store, sessions, env, document: env }).start();
});

describe("snapshot", () => {
  it("substitui o estado e descarta versão menor", () => {
    // Act
    socket.fire("room:snapshot", view({ stateVersion: 5, gameState: "playing" }));
    socket.fire("room:snapshot", view({ stateVersion: 4, gameState: "waiting" }));

    // Assert
    expect(store.get().room?.stateVersion).toBe(5);
    expect(store.get().room?.gameState).toBe("playing");
  });

  it("snapshot de outra sala substitui mesmo com versão menor", () => {
    // Act
    socket.fire("room:snapshot", view({ stateVersion: 9 }));
    socket.fire("room:snapshot", view({ id: "ZZZ999", stateVersion: 1 }));

    // Assert
    expect(store.get().room?.id).toBe("ZZZ999");
  });
});

describe("queda e volta", () => {
  it("queda de rede mantém a sala e mostra reconectando", () => {
    // Arrange
    socket.fire("connect");
    socket.fire("room:snapshot", view());

    // Act
    socket.fire("disconnect", "transport close");

    // Assert
    expect(store.get().status).toBe("reconnecting");
    expect(store.get().room).not.toBeNull();
  });

  it("ao voltar ao app desconectado, reconecta na hora", () => {
    // Arrange
    socket.fire("disconnect", "transport close");
    const before = socket.connectCalls;

    // Act
    env.dispatchEvent(new Event("visibilitychange"));

    // Assert
    expect(socket.connectCalls).toBe(before + 1);
  });

  it("ao voltar ao app com socket zumbi (sonda sem resposta), força nova conexão", async () => {
    // Arrange
    socket.connected = true;
    socket.fire("connect");
    socket.probeResult = "timeout";
    const before = socket.connectCalls;

    // Act
    env.dispatchEvent(new Event("visibilitychange"));
    await vi.waitFor(() => expect(socket.disconnect).toHaveBeenCalled());

    // Assert
    expect(socket.connectCalls).toBe(before + 1);
  });

  it("online e pageshow também disparam a reconexão", () => {
    // Arrange
    socket.fire("disconnect", "transport close");
    const before = socket.connectCalls;

    // Act
    env.dispatchEvent(new Event("online"));
    env.dispatchEvent(new Event("pageshow"));

    // Assert
    expect(socket.connectCalls).toBe(before + 2);
  });

  it("aba oculta não tenta reconectar", () => {
    // Arrange
    socket.fire("disconnect", "transport close");
    env.visibilityState = "hidden";
    const before = socket.connectCalls;

    // Act
    env.dispatchEvent(new Event("visibilitychange"));

    // Assert
    expect(socket.connectCalls).toBe(before);
  });
});

describe("respostas definitivas do servidor", () => {
  it("INVALID_SESSION apaga a sessão, marca perdida e reconecta sem token", () => {
    // Arrange
    sessions.save({ roomId: "ABC123", playerId: "p1", sessionToken: "t" });
    socket.fire("room:snapshot", view());
    const before = socket.connectCalls;

    // Act
    socket.fire("connect_error", Object.assign(new Error("x"), { data: { code: "INVALID_SESSION" } }));

    // Assert
    expect(sessions.get()).toBeNull();
    expect(store.get().room).toBeNull();
    expect(store.get().ended).toBe("lost");
    expect(socket.connectCalls).toBe(before + 1);
  });

  it("PROTOCOL_MISMATCH marca desatualizado e não reconecta", () => {
    // Arrange
    const before = socket.connectCalls;

    // Act
    socket.fire("connect_error", Object.assign(new Error("x"), { data: { code: "PROTOCOL_MISMATCH" } }));
    env.dispatchEvent(new Event("visibilitychange"));

    // Assert
    expect(store.get().status).toBe("outdated");
    expect(socket.connectCalls).toBe(before);
  });

  it("erro de rede no connect não apaga a sessão", () => {
    // Arrange
    sessions.save({ roomId: "ABC123", playerId: "p1", sessionToken: "t" });

    // Act
    socket.fire("connect_error", new Error("xhr poll error"));

    // Assert
    expect(sessions.get()).not.toBeNull();
    expect(store.get().status).toBe("reconnecting");
  });

  it("session:ended apaga sessão e sala com o motivo", () => {
    // Arrange
    sessions.save({ roomId: "ABC123", playerId: "p1", sessionToken: "t" });
    socket.fire("room:snapshot", view());

    // Act
    socket.fire("session:ended", { reason: "kicked" });

    // Assert
    expect(sessions.get()).toBeNull();
    expect(store.get().room).toBeNull();
    expect(store.get().ended).toBe("kicked");
  });

  it("session:replaced marca substituída e não reconecta sozinho", () => {
    // Arrange
    socket.fire("session:replaced");
    socket.fire("disconnect", "io server disconnect");
    const before = socket.connectCalls;

    // Act
    env.dispatchEvent(new Event("visibilitychange"));

    // Assert
    expect(store.get().status).toBe("replaced");
    expect(socket.connectCalls).toBe(before);
  });
});
