"use client";

import { AnimatePresence, motion } from "framer-motion";
import { GameEndPayload } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ResultModalProps {
  isOpen: boolean;
  payload: GameEndPayload | null;
  mySlot: "A" | "B" | undefined;
  onExitRoom: () => void;
  onPlayAgain: () => void;
}

export function ResultModal({
  isOpen,
  payload,
  mySlot,
  onExitRoom,
  onPlayAgain
}: ResultModalProps) {
  if (!payload) {
    return null;
  }

  const didWin = payload.reason === "guessed-correctly" && payload.winner === mySlot;
  const didLose = payload.reason === "guessed-correctly" && payload.loser === mySlot;
  const opponentLeft = payload.reason === "opponent-left";
  const title = opponentLeft ? "Opponent Left" : didWin ? "You Win!" : "You Lose";
  const icon = opponentLeft ? "🚪" : didWin ? "🎉" : "😢";
  const subtitle = opponentLeft
    ? "The other player left before the match could finish."
    : didWin
      ? "You guessed the number correctly!"
      : "Opponent guessed your number!";

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 py-6 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              x: didLose ? [0, -8, 8, -6, 6, 0] : 0
            }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{
              duration: 0.28,
              x: { duration: 0.42 }
            }}
            className={cn(
              "relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/90 p-6 shadow-[0_30px_120px_rgba(2,8,23,0.75)]",
              didLose ? "animate-[modal-shake_0.5s_ease-in-out]" : ""
            )}
          >
            {didWin ? <ConfettiLayer /> : null}

            <div className="relative z-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-4xl">
                {icon}
              </div>

              <div className="mt-5 text-center">
                <h2 className="text-3xl font-semibold text-white sm:text-4xl">{title}</h2>
                <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">{subtitle}</p>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <RevealCard label="Your Number" value={payload.yourNumber} tone="accent" />
                <RevealCard
                  label="Opponent's Number"
                  value={payload.opponentNumber}
                  tone={opponentLeft && payload.opponentNumber === null ? "muted" : "neutral"}
                />
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="min-h-12 rounded-2xl bg-accent px-5 py-3 text-sm font-semibold text-ink transition hover:brightness-110 active:scale-[0.98] sm:text-base"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={onExitRoom}
                  className="min-h-12 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-[0.98] sm:text-base"
                >
                  Exit Room
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function RevealCard({
  label,
  tone,
  value
}: {
  label: string;
  tone: "accent" | "neutral" | "muted";
  value: number | null;
}) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border p-4 text-left",
        tone === "accent"
          ? "border-accent/30 bg-accent/10"
          : tone === "muted"
            ? "border-white/10 bg-white/5"
            : "border-gold/20 bg-gold/10"
      )}
    >
      <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-white">{value ?? "--"}</p>
    </div>
  );
}

function ConfettiLayer() {
  const pieces = Array.from({ length: 18 }, (_, index) => ({
    id: index,
    left: `${(index * 17) % 100}%`,
    delay: index * 0.04,
    duration: 1.6 + (index % 5) * 0.18,
    rotate: (index % 2 === 0 ? 1 : -1) * (20 + index * 4),
    color:
      index % 3 === 0 ? "bg-accent" : index % 3 === 1 ? "bg-gold" : "bg-blush"
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((piece) => (
        <motion.span
          key={piece.id}
          initial={{ opacity: 0, y: -24, rotate: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            y: [0, 60, 180, 260],
            rotate: [0, piece.rotate]
          }}
          transition={{
            duration: piece.duration,
            delay: piece.delay,
            repeat: Number.POSITIVE_INFINITY,
            repeatDelay: 1.2
          }}
          className={cn("absolute top-0 h-3 w-2 rounded-full", piece.color)}
          style={{ left: piece.left }}
        />
      ))}
    </div>
  );
}
