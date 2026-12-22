import type { ClientErrorCode } from "./index";

const MESSAGES: Record<ClientErrorCode, string> = {
  INVALID_PAYLOAD: "Dados inválidos. Confira e tente de novo.",
  RATE_LIMITED: "Muitas ações seguidas. Espere um instante.",
  INTERNAL: "Erro no servidor. Tente de novo.",
  PROTOCOL_MISMATCH: "Há uma nova versão do jogo. Recarregue a página.",
  INVALID_SESSION: "Sua sessão expirou.",
  NOT_IN_ROOM: "Você não está em uma sala.",
  ALREADY_IN_ROOM: "Você já está em uma sala.",
  ROOM_NOT_FOUND: "Sala não encontrada.",
  ROOM_FULL: "A sala está cheia.",
  SERVER_FULL: "Servidor lotado no momento. Tente mais tarde.",
  NAME_TAKEN: "Já existe alguém com esse nome na sala.",
  GAME_ALREADY_STARTED: "O jogo já começou nesta sala.",
  NOT_OWNER: "Só o dono da sala pode fazer isso.",
  WRONG_PHASE: "Essa ação não está disponível agora.",
  NOT_ENOUGH_PLAYERS: "São necessários pelo menos 2 jogadores.",
  ALREADY_ASSIGNED: "Você já atribuiu um personagem.",
  PLAYER_NOT_FOUND: "Jogador não encontrado.",
  CANNOT_KICK_SELF: "Você não pode remover a si mesmo.",
  TIMEOUT: "O servidor demorou a responder. Tente de novo.",
  OFFLINE: "Sem conexão. Aguarde reconectar.",
};

/** Mensagem em português para o código de erro. */
export function errorMessage(code: ClientErrorCode): string {
  return MESSAGES[code] ?? MESSAGES.INTERNAL;
}
