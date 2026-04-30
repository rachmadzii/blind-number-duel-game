"use client";

import { FormEvent, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  ClientRoomState,
  ClosenessLevel,
  NumberRange,
  PlayerSlot,
  ReactionEvent
} from "@/lib/types";

const closenessTone: Record<ClosenessLevel, string> = {
  far: "text-slate-300",
  close: "text-gold",
  "very close": "text-accent"
};

interface GameDashboardProps {
  error: string | null;
  guess: string;
  isModalOpen: boolean;
  isProcessing: boolean;
  rangeMax: NumberRange;
  reactions: ReactionEvent[];
  reactionOptions: string[];
  roomCodeInput: string;
  roomState: ClientRoomState | null;
  status: string;
  timeLeft: string;
  onAutoMatch: () => void;
  onCreateRoom: () => void;
  onGuessChange: (value: string) => void;
  onJoinRoom: () => void;
  onReaction: (emoji: string) => void;
  onRangeChange: (value: NumberRange) => void;
  onRoomCodeChange: (value: string) => void;
  onSubmitGuess: () => void;
}

export function GameDashboard({
  error,
  guess,
  isModalOpen,
  isProcessing,
  rangeMax,
  reactions,
  reactionOptions,
  roomCodeInput,
  roomState,
  status,
  timeLeft,
  onAutoMatch,
  onCreateRoom,
  onGuessChange,
  onJoinRoom,
  onReaction,
  onRangeChange,
  onRoomCodeChange,
  onSubmitGuess
}: GameDashboardProps) {
  const mySlot = roomState?.mySlot;
  const opponentSlot = mySlot === "A" ? "B" : mySlot === "B" ? "A" : null;
  const latestFeedback = roomState?.feedbackLog[0];
  const currentTurnLabel = roomState?.currentTurn
    ? roomState.currentTurn === roomState.mySlot
      ? "Your Turn"
      : "Opponent's Turn"
    : "Waiting";
  const canStartMatchmaking = !roomState || roomState.gameStatus === "finished";
  const canSubmitGuess = Boolean(roomState?.canGuess && guess.trim() && !isProcessing && !isModalOpen);
  const connectedCount = roomState?.players.filter((player) => player.connected).length ?? 0;
  const feedbackMessage =
    latestFeedback && latestFeedback.guess !== -1
      ? `Player ${latestFeedback.by} guessed ${latestFeedback.guess}`
      : roomState?.gameStatus === "waiting"
        ? "Waiting for a second player to join."
        : "Guesses and hints will appear here.";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSubmitGuess) {
      onSubmitGuess();
    }
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-aura px-4 py-4 text-white sm:px-6 sm:py-6 lg:px-8 lg:py-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 sm:gap-6">
        <section
          className={cn(
            "rounded-[1.75rem] border border-white/10 bg-white/10 p-4 shadow-glow backdrop-blur-xl transition sm:p-6 lg:p-8",
            isModalOpen ? "pointer-events-none select-none blur-[1px]" : ""
          )}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 max-w-3xl">
              <p className="text-xs uppercase tracking-[0.35em] text-accent/80 sm:text-sm">
                Real-Time Multiplayer
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                Blind Number Duel
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base sm:leading-7 lg:text-lg">
                Each player receives a secret number, but only your own number is visible to you.
                Read the server hints, trade turns, and crack your opponent's hidden value first.
              </p>
            </div>

            <div className="w-full min-w-0 max-w-xl rounded-[1.5rem] border border-white/10 bg-slate-950/35 p-4 sm:p-5">
              <div className="grid gap-3">
                <label className="text-xs font-medium uppercase tracking-[0.3em] text-slate-400 sm:text-sm">
                  Number Range
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[10, 100].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onRangeChange(value as NumberRange)}
                      className={cn(
                        "min-h-11 rounded-2xl px-4 py-3 text-sm font-semibold transition active:scale-[0.98] sm:min-h-12",
                        rangeMax === value
                          ? "bg-accent text-ink shadow-[0_12px_30px_rgba(94,234,212,0.25)]"
                          : "bg-white/5 text-white hover:bg-white/10"
                      )}
                    >
                      1-{value}
                    </button>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!canStartMatchmaking}
                    onClick={onAutoMatch}
                    className="min-h-11 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-ink transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-12"
                  >
                    Auto Match
                  </button>
                  <button
                    type="button"
                    disabled={!canStartMatchmaking}
                    onClick={onCreateRoom}
                    className="min-h-11 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-12"
                  >
                    Create Room
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <input
                    value={roomCodeInput}
                    onChange={(event) => onRoomCodeChange(event.target.value.toUpperCase())}
                    placeholder="Enter room code"
                    className="min-h-11 w-full min-w-0 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-accent/60 sm:min-h-12"
                  />
                  <button
                    type="button"
                    disabled={!roomCodeInput.trim() || !canStartMatchmaking}
                    onClick={onJoinRoom}
                    className="min-h-11 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-12"
                  >
                    Join Room
                  </button>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                  {status}
                </div>
                {error ? (
                  <div className="rounded-2xl border border-blush/20 bg-blush/10 px-4 py-3 text-sm text-blush">
                    {error}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section
          className={cn(
            "grid gap-4 transition lg:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.85fr)] lg:gap-6",
            isModalOpen ? "pointer-events-none select-none blur-[2px]" : ""
          )}
        >
          <div className="min-w-0">
            <motion.section
              layout
              className="rounded-[1.75rem] border border-white/10 bg-slate-950/30 p-4 shadow-glow backdrop-blur-xl sm:p-6"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <StatusCard
                  label="Your Number"
                  value={roomState?.myNumber ? roomState.myNumber.toString() : "--"}
                  tone="accent"
                  helper="Only your assigned number is sent to this client."
                />
                <StatusCard
                  label="Turn"
                  value={currentTurnLabel}
                  tone={roomState?.canGuess ? "accent" : "neutral"}
                  helper={roomState?.canGuess ? "Make your guess now." : "Waiting for the opponent."}
                />
                <StatusCard
                  label="Timer"
                  value={roomState?.turnExpiresAt ? `${timeLeft}s` : "--"}
                  tone="neutral"
                  helper={`Range 1-${roomState?.rangeMax ?? rangeMax}`}
                />
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
                <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 sm:p-5">
                  <div className="flex flex-col gap-2">
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400 sm:text-sm">
                      Guess Panel
                    </p>
                    <h2 className="text-2xl font-semibold sm:text-3xl">Take the shot</h2>
                    <p className="text-sm leading-6 text-slate-300 sm:text-base">
                      Guess the opponent's number between 1 and {roomState?.rangeMax ?? rangeMax}.
                    </p>
                  </div>

                  <form className="mt-5 grid gap-3" onSubmit={handleSubmit}>
                    <label className="text-sm font-medium text-slate-200">Your Guess</label>
                    <input
                      type="number"
                      min={1}
                      max={roomState?.rangeMax ?? rangeMax}
                      value={guess}
                      onChange={(event) => onGuessChange(event.target.value)}
                      disabled={!roomState?.canGuess || isProcessing}
                      placeholder={`Type a number from 1-${roomState?.rangeMax ?? rangeMax}`}
                      className="min-h-12 w-full min-w-0 rounded-2xl border border-white/10 bg-slate-950/65 px-4 py-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-accent/60 disabled:cursor-not-allowed disabled:opacity-60 sm:text-lg"
                    />
                    <button
                      type="submit"
                      disabled={!canSubmitGuess}
                      className="min-h-12 rounded-2xl bg-accent px-5 py-3 text-sm font-semibold text-ink transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                    >
                      {isProcessing ? "Checking guess..." : "Submit Guess"}
                    </button>
                  </form>

                  <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-slate-950/45 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Latest Feedback</p>
                        <p className="mt-2 text-sm text-slate-300 sm:text-base">{feedbackMessage}</p>
                      </div>
                      {isProcessing ? (
                        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs text-slate-200">
                          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
                          Processing
                        </div>
                      ) : null}
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={roomState?.feedbackLog[0]?.createdAt ?? "idle"}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4"
                      >
                        {latestFeedback ? (
                          latestFeedback.guess === -1 ? (
                            <p className="text-sm text-slate-200 sm:text-base">
                              {roomState?.disconnectMessage ?? "Turn passed."}
                            </p>
                          ) : (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300 sm:text-base">
                                <span className="rounded-full bg-white/10 px-3 py-1.5">
                                  Player {latestFeedback.by}
                                </span>
                                <span>Hint:</span>
                                <span className="text-lg font-semibold uppercase text-accent">
                                  {latestFeedback.result}
                                </span>
                              </div>
                              <span className={cn("text-sm font-semibold uppercase", closenessTone[latestFeedback.closeness])}>
                                {latestFeedback.closeness}
                              </span>
                            </div>
                          )
                        ) : (
                          <p className="text-sm text-slate-300 sm:text-base">
                            Higher, lower, or correct will appear here after each turn.
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 sm:p-5">
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400 sm:text-sm">
                    Quick Status
                  </p>
                  <div className="mt-4 space-y-3">
                    <InlineStat label="Room" value={roomState?.roomId ?? "-----"} />
                    <InlineStat label="You" value={mySlot ? `Player ${mySlot}` : "--"} />
                    <InlineStat
                      label="Opponent"
                      value={opponentSlot ? `Player ${opponentSlot}` : "Waiting"}
                    />
                    <InlineStat label="Players Ready" value={`${connectedCount}/2`} />
                  </div>

                  <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                    <p className="text-sm font-semibold text-white">
                      {roomState?.canGuess ? "Your Turn" : "Opponent's Turn"}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {roomState?.canGuess
                        ? "Your input is unlocked. Submit a valid guess before the timer runs out."
                        : "Your input is locked until the other player finishes their move."}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {reactionOptions.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onReaction(emoji)}
                        disabled={!roomState || isModalOpen}
                        className="min-h-11 min-w-11 rounded-2xl border border-white/10 bg-slate-950/55 px-4 py-2 text-2xl transition hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.section>
          </div>

          <div className="min-w-0 space-y-4 sm:space-y-6">
            <InfoPanel title="Room Info">
              <div className="grid gap-3 sm:grid-cols-2">
                {(["A", "B"] as PlayerSlot[]).map((slot) => {
                  const connected = roomState?.players.find((player) => player.slot === slot)?.connected;
                  const isMe = slot === roomState?.mySlot;
                  const isTurn = slot === roomState?.currentTurn;
                  return (
                    <div
                      key={slot}
                      className={cn(
                        "rounded-2xl border p-4 transition",
                        isTurn ? "border-accent/40 bg-accent/10" : "border-white/10 bg-white/5"
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">
                            {isMe ? "You" : "Opponent"}
                          </p>
                          <p className="mt-2 text-lg font-semibold text-white">Player {slot}</p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-semibold",
                            connected ? "bg-emerald-400/15 text-emerald-300" : "bg-blush/15 text-blush"
                          )}
                        >
                          {connected ? "Connected" : "Offline"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </InfoPanel>

            <InfoPanel title="Battle Feed">
              <div className="space-y-3">
                {roomState?.feedbackLog.length ? (
                  roomState.feedbackLog.map((item) => (
                    <div key={item.createdAt} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      {item.guess === -1 ? (
                        <p className="text-sm text-slate-300">Turn timed out.</p>
                      ) : (
                        <>
                          <p className="text-sm text-slate-300">
                            Player {item.by} guessed{" "}
                            <span className="font-semibold text-white">{item.guess}</span>
                          </p>
                          <p className="mt-2 text-sm uppercase text-accent">
                            {item.result} / {item.closeness}
                          </p>
                        </>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                    No guesses yet.
                  </div>
                )}
              </div>
            </InfoPanel>

            <InfoPanel title="Reactions">
              <div className="flex min-h-24 flex-wrap gap-3">
                {reactions.length ? (
                  reactions.map((reaction) => (
                    <motion.div
                      key={`${reaction.createdAt}-${reaction.by}`}
                      initial={{ opacity: 0, scale: 0.85, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center"
                    >
                      <div className="text-2xl">{reaction.emoji}</div>
                      <div className="mt-1 text-xs text-slate-400">Player {reaction.by}</div>
                    </motion.div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
                    Send a reaction to stir the room.
                  </div>
                )}
              </div>
            </InfoPanel>

            <InfoPanel title="Match Result">
              <div className="space-y-3 text-sm text-slate-300">
                <p>
                  Phase: <span className="font-semibold text-white">{roomState?.gameStatus ?? "idle"}</span>
                </p>
                {roomState?.disconnectMessage ? (
                  <div className="rounded-2xl border border-blush/20 bg-blush/10 p-3 text-blush">
                    {roomState.disconnectMessage}
                  </div>
                ) : null}
                {roomState?.gameStatus === "finished" ? (
                  <div className="rounded-3xl border border-accent/20 bg-accent/10 p-4">
                    <p className="text-lg font-semibold text-white">Match complete</p>
                    <p className="mt-2 text-sm leading-6 text-slate-200">
                      The final reveal and actions are available in the result modal.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-slate-300">
                    The server shares only your own number and room metadata. Opponent values stay on
                    the server for the entire session.
                  </p>
                )}
              </div>
            </InfoPanel>
          </div>
        </section>
      </div>
    </main>
  );
}

function StatusCard({
  helper,
  label,
  tone,
  value
}: {
  helper: string;
  label: string;
  tone: "accent" | "neutral";
  value: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border p-4 sm:p-5",
        tone === "accent" ? "border-accent/30 bg-accent/10" : "border-white/10 bg-white/5"
      )}
    >
      <p className="text-xs uppercase tracking-[0.28em] text-slate-400">{label}</p>
      <p className="mt-3 break-words text-2xl font-semibold text-white sm:text-3xl">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-300">{helper}</p>
    </div>
  );
}

function InlineStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="max-w-[70%] break-words text-right text-sm font-semibold text-white">{value}</span>
    </div>
  );
}

function InfoPanel({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="rounded-[1.75rem] border border-white/10 bg-slate-950/30 p-4 shadow-glow backdrop-blur-xl sm:p-6">
      <p className="text-xs uppercase tracking-[0.3em] text-slate-400 sm:text-sm">{title}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
