import { useState } from "react";
import { Button } from "../components/ui/Button";
import { RoomCode } from "../components/game/RoomCode";
import { Card } from "../components/ui/Card";
import { Container } from "../components/layout/Container";
import { Header } from "../components/layout/Header";
import { BackgroundLayout } from "../components/layout/BackgroundLayout";
import { MIN_PLAYERS, MAX_PLAYERS } from "../utils/constants";
import { Users, User, Play, AlertCircle, Crown, LogOut, X } from "lucide-react";
import { useCurrentRoom } from "../hooks/useCurrentRoom";
import { useConfirmDialog } from "../hooks/useConfirmDialog";
import { useToast } from "../hooks/useToast";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { actions } from "../realtime";
import { errorMessage } from "../realtime/errors";

export function Lobby() {
  const { room, isOwner, isOnline } = useCurrentRoom();
  const [isStarting, setIsStarting] = useState(false);
  const dialog = useConfirmDialog();
  const toast = useToast();

  const playerId = room?.youId;
  const canStartGame =
    isOwner && isOnline && !!room && room.players.length >= MIN_PLAYERS;

  const handleStartGame = async () => {
    if (!canStartGame || isStarting) return;
    setIsStarting(true);
    const ack = await actions.start();
    setIsStarting(false);
    if (!ack.ok) toast.error(errorMessage(ack.code));
  };

  const handleLeave = () => {
    void actions.leave();
  };

  const handleKick = async (id: string, name: string) => {
    const confirmed = await dialog.open({
      title: "Remover jogador?",
      message: `${name} sairá da sala e perderá o lugar.`,
      confirmText: "Remover",
      cancelText: "Cancelar",
      isDangerous: true,
    });
    if (!confirmed) return;
    const ack = await actions.kick(id);
    if (!ack.ok) toast.error(errorMessage(ack.code));
  };

  if (!room) {
    return (
      <BackgroundLayout speed={0.3} direction="diagonal">
        <Header />
        <Container>
          <div className="flex items-center justify-center py-4 px-4 min-h-[calc(100vh-80px)]">
            <div className="text-center">
              <div className="animate-spin inline-block h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mb-4"></div>
              <p className="text-gray-300">Carregando sala...</p>
            </div>
          </div>
        </Container>
      </BackgroundLayout>
    );
  }

  return (
    <BackgroundLayout speed={0.3} direction="diagonal">
      <Header />
      <Container className="px-2 sm:px-4">
        <div className="py-2 sm:py-4 px-0 min-h-[calc(100vh-80px)] flex items-center justify-center">
          <div className="w-full max-w-2xl">
            <div className="text-center mb-4 sm:mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 mb-2 sm:mb-3">
                <Users size={24} className="text-white sm:w-8 sm:h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white mb-1 sm:mb-2">
                Sala de Espera
              </h2>
              <p className="text-gray-400 text-xs sm:text-sm">
                Aguardando todos os jogadores
              </p>
            </div>

            <Card className="mb-4 sm:mb-6 bg-gradient-to-br from-slate-900/50 to-slate-800/50 border border-cyan-500/20">
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <p className="text-xs sm:text-sm text-gray-400 font-medium mb-2 sm:mb-3">
                    Código da Sala
                  </p>
                  <p className="text-3xl sm:text-4xl md:text-5xl font-mono font-bold text-cyan-400 tracking-widest drop-shadow-lg">
                    {room.id}
                  </p>
                </div>

                {isOwner && (
                  <div className="inline-flex items-center gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-yellow-500/15 border border-yellow-500/40 text-yellow-300 text-xs font-medium">
                    <Crown size={12} className="sm:w-4 sm:h-4" />
                    Você é o Dono
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-1 sm:pt-2">
                  <RoomCode code={room.id} />
                </div>
              </div>
            </Card>

            <Card className="mb-4 sm:mb-6">
              <div className="mb-3 sm:mb-4">
                <div className="flex items-center gap-2 mb-2 sm:mb-3 pb-2 sm:pb-3 border-b border-[#2d3748]">
                  <Users size={16} className="text-cyan-400 sm:w-5 sm:h-5" />
                  <span className="text-xs sm:text-sm md:text-base font-bold text-white">
                    Jogadores ({room.players.length}/{MAX_PLAYERS})
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
                  {room.players.map((player) => (
                    <div
                      key={player.id}
                      className={`relative rounded-lg p-2 sm:p-3 transition-all duration-200 transform hover:scale-105 ${
                        player.isConnected ? "" : "opacity-50"
                      } ${
                        player.id === playerId
                          ? "bg-[#1a1e2e] border-2 border-blue-500 shadow-lg shadow-blue-500/20"
                          : "bg-[#1a1e2e] border border-[#2d3748] hover:border-[#3d4758]"
                      }`}
                    >
                      {isOwner && player.id !== playerId && (
                        <button
                          type="button"
                          onClick={() => handleKick(player.id, player.name)}
                          aria-label={`Remover ${player.name}`}
                          className="absolute top-1 right-1 p-1 rounded text-gray-500 hover:text-red-400 hover:bg-red-500/10"
                        >
                          <X size={14} />
                        </button>
                      )}
                      <div className="flex flex-col items-center text-center gap-1 sm:gap-2">
                        <div
                          className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border-2 ${
                            player.id === playerId
                              ? "border-blue-500 bg-blue-500/10"
                              : "border-purple-400 bg-transparent"
                          }`}
                        >
                          <User
                            size={16}
                            className={`${
                              player.id === playerId
                                ? "text-blue-400 sm:w-5 sm:h-5"
                                : "text-purple-400 sm:w-5 sm:h-5"
                            }`}
                          />
                        </div>

                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          <p
                            className={`text-xs sm:text-sm font-bold truncate ${
                              player.id === playerId
                                ? "text-blue-300"
                                : "text-gray-200"
                            }`}
                          >
                            {player.name}
                          </p>
                          {player.isOwner && (
                            <Crown
                              size={10}
                              className="text-yellow-400 flex-shrink-0 sm:w-3 sm:h-3"
                            />
                          )}
                        </div>
                        {!player.isConnected && (
                          <p className="text-[10px] text-gray-400">offline</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {room.players.length < MIN_PLAYERS && (
              <Card className="mb-4 sm:mb-6 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/30 backdrop-blur-sm">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-amber-500/20 border border-amber-500/50">
                    <AlertCircle
                      size={16}
                      className="text-amber-400 sm:w-5 sm:h-5"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-amber-100 mb-0.5">
                      Aguardando Jogadores
                    </p>
                    <p className="text-xs text-amber-200/80">
                      {MIN_PLAYERS - room.players.length} jogador
                      {MIN_PLAYERS - room.players.length !== 1 ? "es" : ""}{" "}
                      faltando
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {!isOwner && (
              <Card className="mb-4 sm:mb-6 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 backdrop-blur-sm">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-cyan-500/20 border border-cyan-500/50">
                    <Play size={16} className="text-cyan-400 sm:w-5 sm:h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-cyan-100 mb-0.5">
                      Aguardando Início
                    </p>
                    <p className="text-xs text-cyan-200/80">
                      O dono iniciará quando estiver pronto
                    </p>
                  </div>
                </div>
              </Card>
            )}

            <div
              className={`flex flex-col gap-2 sm:gap-3 ${
                isOwner ? "md:flex-row" : "md:items-center md:justify-center"
              }`}
            >
              {isOwner && (
                <Button
                  onClick={handleStartGame}
                  disabled={!canStartGame || isStarting}
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-600 disabled:to-gray-600 text-white font-bold py-2 sm:py-2.5 md:py-3 rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95 text-xs sm:text-sm md:text-base"
                >
                  {isStarting ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="animate-spin inline-block h-3 w-3 sm:h-4 sm:w-4 border-2 border-white border-t-transparent rounded-full"></div>
                      Iniciando...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Play size={16} className="sm:w-5 sm:h-5" />
                      Iniciar Jogo
                    </span>
                  )}
                </Button>
              )}
              <Button
                variant="danger"
                onClick={handleLeave}
                className={`${
                  isOwner ? "flex-1" : "md:w-auto w-full"
                } py-2 sm:py-2.5 md:py-3 rounded-lg text-xs sm:text-sm md:text-base`}
              >
                <span className="flex items-center justify-center gap-2">
                  <LogOut size={16} className="sm:w-5 sm:h-5" />
                  Sair da Sala
                </span>
              </Button>
            </div>
          </div>
        </div>
      </Container>
      <ConfirmDialog
        isOpen={dialog.isOpen}
        title={dialog.options.title}
        message={dialog.options.message}
        confirmText={dialog.options.confirmText}
        cancelText={dialog.options.cancelText}
        isDangerous={dialog.options.isDangerous}
        onConfirm={dialog.confirm}
        onCancel={dialog.close}
      />
    </BackgroundLayout>
  );
}
