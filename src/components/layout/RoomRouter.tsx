import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { LogIn, LogOut } from "lucide-react";
import type { RoomNotice } from "../../protocol/contract";
import { sessions, socket, store, useGameStore } from "../../realtime";

const ENDED_MESSAGES = {
  kicked: "Você foi removido da sala pelo dono.",
  "room-closed": "A sala foi encerrada.",
  lost: "Sua sessão expirou. Entre na sala de novo.",
  left: null,
} as const;

/**
 * Único ponto de navegação ligado ao estado da sala: leva para lobby/jogo conforme o
 * snapshot, volta à Home só por fim de sessão definitivo e mostra os avisos da sala.
 */
export function RoomRouter() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const room = useGameStore((s) => s.room);
  const ended = useGameStore((s) => s.ended);

  useEffect(() => {
    const inRoomRoute = pathname.startsWith("/lobby/") || pathname.startsWith("/game/");

    if (room) {
      const target = room.gameState === "waiting" ? `/lobby/${room.id}` : `/game/${room.id}`;
      if (pathname !== target) navigate(target, { replace: true });
      return;
    }

    if (inRoomRoute && !sessions.get()) navigate("/", { replace: true });
  }, [room, pathname, navigate]);

  useEffect(() => {
    if (!ended) return;
    const message = ENDED_MESSAGES[ended];
    if (message) toast.error(message, { duration: 4000 });
    store.set({ ended: null });
    navigate("/", { replace: true });
  }, [ended, navigate]);

  useEffect(() => {
    const onNotice = (notice: RoomNotice) => {
      const joined = notice.type === "player-joined";
      const text = joined
        ? `${notice.name} entrou na sala`
        : notice.type === "player-kicked"
          ? `${notice.name} foi removido da sala`
          : `${notice.name} saiu da sala`;
      toast.custom(
        () => (
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-medium ${
              joined
                ? "bg-gradient-to-r from-green-950/80 to-emerald-950/80 border-green-700/50 text-green-100"
                : "bg-gradient-to-r from-orange-950/80 to-red-950/80 border-orange-700/50 text-orange-100"
            }`}
          >
            {joined ? (
              <LogIn className="w-5 h-5 flex-shrink-0" />
            ) : (
              <LogOut className="w-5 h-5 flex-shrink-0" />
            )}
            <span>{text}</span>
          </div>
        ),
        { duration: 2000 }
      );
    };
    socket.on("room:notice", onNotice);
    return () => {
      socket.off("room:notice", onNotice);
    };
  }, []);

  return null;
}
