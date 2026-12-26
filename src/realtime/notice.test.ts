import { describe, expect, it } from "vitest";
import { connectionNotice } from "./notice";

const base = { everConnected: true, inRoom: false, online: true } as const;

describe("connectionNotice", () => {
  it("avisa que o servidor está acordando enquanto a primeira conexão não vem", () => {
    for (const status of ["connecting", "reconnecting"] as const) {
      expect(connectionNotice({ ...base, status, everConnected: false })).toBe("waking");
    }
  });

  it("não culpa o servidor quando o aparelho está sem internet", () => {
    const state = { ...base, status: "reconnecting", everConnected: false, online: false } as const;
    expect(connectionNotice({ ...state, inRoom: true })).toBe("reconnecting");
    expect(connectionNotice(state)).toBeNull();
  });

  it("mostra reconectando só para quem tem lugar numa sala", () => {
    expect(connectionNotice({ ...base, status: "reconnecting", inRoom: true })).toBe("reconnecting");
    expect(connectionNotice({ ...base, status: "reconnecting" })).toBeNull();
  });

  it("mantém os avisos de outra aba e versão antiga, e nada quando conectado", () => {
    expect(connectionNotice({ ...base, status: "replaced" })).toBe("replaced");
    expect(connectionNotice({ ...base, status: "outdated" })).toBe("outdated");
    expect(connectionNotice({ ...base, status: "connected" })).toBeNull();
  });
});
