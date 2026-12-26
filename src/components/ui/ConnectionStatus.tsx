import { useEffect, useState } from "react";
import { RefreshCw, WifiOff, MonitorSmartphone } from "lucide-react";
import { Button } from "./Button";
import { connection, sessions, useGameStore } from "../../realtime";
import { connectionNotice, NOTICE_DELAY_MS, type ConnectionNotice } from "../../realtime/notice";

/**
 * Faixa de status da conexão: aparece só quando há algo a dizer (servidor
 * acordando, reconectando, aberto em outra aba, versão desatualizada), sem toasts em cascata.
 */
export function ConnectionStatus() {
  const status = useGameStore((s) => s.status);
  const hasRoom = useGameStore((s) => s.room !== null);
  const everConnected = useGameStore((s) => s.everConnected);
  const [shown, setShown] = useState<ConnectionNotice | null>(null);

  const notice = connectionNotice({
    status,
    everConnected,
    inRoom: hasRoom || sessions.get() !== null,
    online: navigator.onLine,
  });

  useEffect(() => {
    if (!notice) {
      setShown(null);
      return;
    }
    const timer = setTimeout(() => setShown(notice), NOTICE_DELAY_MS[notice]);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!notice || shown !== notice) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm z-50"
      role="status"
      aria-live="polite"
    >
      <div className="bg-slate-900/95 border border-slate-700 rounded-lg shadow-lg p-4 text-sm">
        {notice === "waking" && (
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 text-cyan-400 flex-shrink-0 motion-safe:animate-spin" />
            <p className="text-slate-100">
              O servidor estava em repouso e está acordando. Isso leva até 1 minuto.
            </p>
          </div>
        )}

        {notice === "reconnecting" && (
          <div className="flex items-center gap-3">
            <WifiOff className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="font-semibold text-slate-100">Reconectando…</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Seu lugar na sala está guardado.
              </p>
            </div>
          </div>
        )}

        {notice === "replaced" && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <MonitorSmartphone className="w-5 h-5 text-cyan-400 flex-shrink-0" />
              <p className="font-semibold text-slate-100">
                A sala foi aberta em outra aba ou aparelho.
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="w-full text-xs"
              onClick={() => connection.reclaim()}
            >
              Jogar por aqui
            </Button>
          </div>
        )}

        {notice === "outdated" && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <RefreshCw className="w-5 h-5 text-cyan-400 flex-shrink-0" />
              <p className="font-semibold text-slate-100">
                Há uma nova versão do jogo.
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="w-full text-xs"
              onClick={() => window.location.reload()}
            >
              Recarregar
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
