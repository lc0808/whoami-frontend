import { useGameStore } from "../realtime";

/** Sala atual (do último snapshot) e atalhos para o jogador local. */
export function useCurrentRoom() {
  const room = useGameStore((s) => s.room);
  const status = useGameStore((s) => s.status);
  const me = room?.players.find((p) => p.id === room.youId) ?? null;

  return {
    room,
    me,
    isOwner: !!room && room.ownerId === room.youId,
    isOnline: status === "connected",
  };
}
