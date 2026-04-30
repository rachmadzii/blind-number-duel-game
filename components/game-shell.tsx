"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameDashboard } from "@/components/game-dashboard";
import { ResultModal } from "@/components/result-modal";
import { getSocket } from "@/lib/socket";
import { formatCountdown } from "@/lib/utils";
import {
  ClientRoomState,
  GameEndPayload,
  NumberRange,
  PlayerSlot,
  ReactionEvent
} from "@/lib/types";

const reactionOptions = ["\u{1F525}", "\u{1F60E}", "\u{1F92F}", "\u{1F3AF}", "\u{1F440}", "\u{26A1}"];

export function GameShell() {
  const socket = useMemo(() => getSocket(), []);
  const [rangeMax, setRangeMax] = useState<NumberRange>(10);
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [guess, setGuess] = useState("");
  const [roomState, setRoomState] = useState<ClientRoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Pick a range and start a duel.");
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);
  const [timeLeft, setTimeLeft] = useState("--");
  const [isProcessing, setIsProcessing] = useState(false);
  const [gameEnd, setGameEnd] = useState<GameEndPayload | null>(null);
  const [shownGameEndId, setShownGameEndId] = useState<number | null>(null);
  const lastPlayedEndId = useRef<number | null>(null);

  useEffect(() => {
    const handleJoined = ({ roomId, mySlot }: { roomId: string; mySlot: PlayerSlot }) => {
      setStatus(`Joined room ${roomId} as Player ${mySlot}.`);
      setError(null);
    };

    const handleUpdate = (nextState: ClientRoomState) => {
      setRoomState(nextState);
      setError(null);
      setGuess("");
      setIsProcessing(false);

      if (nextState.gameStatus !== "finished") {
        setGameEnd(null);
        setShownGameEndId(null);
      }
    };

    const handleError = ({ message }: { message: string }) => {
      setError(message);
      setIsProcessing(false);
    };

    const handleReaction = (reaction: ReactionEvent) => {
      setReactions((current) => [reaction, ...current].slice(0, 6));
    };

    const handleGameEnd = (payload: GameEndPayload) => {
      setIsProcessing(false);
      setGameEnd((current) => (current?.endedAt === payload.endedAt ? current : payload));
      setShownGameEndId((current) => (current === payload.endedAt ? current : payload.endedAt));
      if (lastPlayedEndId.current !== payload.endedAt) {
        lastPlayedEndId.current = payload.endedAt;
        playResultSound(payload);
      }
    };

    const handleLeftRoom = () => {
      resetLobby();
    };

    socket.on("room:joined", handleJoined);
    socket.on("room:left", handleLeftRoom);
    socket.on("room:update", handleUpdate);
    socket.on("room:error", handleError);
    socket.on("room:reaction", handleReaction);
    socket.on("game:end", handleGameEnd);

    return () => {
      socket.off("room:joined", handleJoined);
      socket.off("room:left", handleLeftRoom);
      socket.off("room:update", handleUpdate);
      socket.off("room:error", handleError);
      socket.off("room:reaction", handleReaction);
      socket.off("game:end", handleGameEnd);
    };
  }, [socket]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(formatCountdown(roomState?.turnExpiresAt ?? null));
    }, 250);

    return () => clearInterval(interval);
  }, [roomState?.turnExpiresAt]);

  const submitGuess = () => {
    if (!roomState) {
      return;
    }

    setIsProcessing(true);
    setError(null);
    socket.emit("game:guess", { roomId: roomState.roomId, guess: Number(guess) });
  };

  const submitReaction = (emoji: string) => {
    if (!roomState) {
      return;
    }

    socket.emit("room:reaction", { roomId: roomState.roomId, emoji });
  };

  const requestRestart = () => {
    if (!roomState) {
      return;
    }

    setGameEnd(null);
    setShownGameEndId(null);
    lastPlayedEndId.current = null;
    socket.emit("game:restart", { roomId: roomState.roomId });
  };

  const leaveRoom = () => {
    if (!roomState) {
      resetLobby();
      return;
    }

    socket.emit("room:leave", { roomId: roomState.roomId });
  };

  return (
    <>
      <GameDashboard
        error={error}
        guess={guess}
        isModalOpen={Boolean(gameEnd && shownGameEndId === gameEnd.endedAt)}
        isProcessing={isProcessing}
        rangeMax={rangeMax}
        reactions={reactions}
        reactionOptions={reactionOptions}
        roomCodeInput={roomCodeInput}
        roomState={roomState}
        status={status}
        timeLeft={timeLeft}
        onAutoMatch={() => socket.emit("room:auto-match", { rangeMax })}
        onCreateRoom={() => socket.emit("room:create", { rangeMax })}
        onGuessChange={setGuess}
        onJoinRoom={() => socket.emit("room:join", { roomId: roomCodeInput.trim() })}
        onReaction={submitReaction}
        onRangeChange={setRangeMax}
        onRoomCodeChange={setRoomCodeInput}
        onSubmitGuess={submitGuess}
      />
      <ResultModal
        isOpen={Boolean(gameEnd && shownGameEndId === gameEnd.endedAt)}
        payload={gameEnd}
        mySlot={roomState?.mySlot}
        onExitRoom={leaveRoom}
        onPlayAgain={requestRestart}
      />
    </>
  );

  function resetLobby() {
    setRoomState(null);
    setGuess("");
    setError(null);
    setStatus("Pick a range and start a duel.");
    setReactions([]);
    setTimeLeft("--");
    setIsProcessing(false);
    setGameEnd(null);
    setShownGameEndId(null);
    lastPlayedEndId.current = null;
    setRoomCodeInput("");
  }
}

function playResultSound(payload: GameEndPayload) {
  if (typeof window === "undefined") {
    return;
  }

  const AudioContextCtor = window.AudioContext ?? (window as typeof window & {
    webkitAudioContext?: typeof AudioContext;
  }).webkitAudioContext;

  if (!AudioContextCtor) {
    return;
  }

  const context = new AudioContextCtor();
  const notes = payload.reason === "guessed-correctly" && payload.winner
    ? [523.25, 659.25, 783.99]
    : [220, 196];

  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    const startAt = context.currentTime + index * 0.12;

    oscillator.type = payload.reason === "guessed-correctly" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gainNode.gain.setValueAtTime(0.0001, startAt);
    gainNode.gain.exponentialRampToValueAtTime(0.05, startAt + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.24);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.26);
  });

  window.setTimeout(() => {
    void context.close().catch(() => undefined);
  }, 900);
}
