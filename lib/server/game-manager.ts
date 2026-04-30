import { Server, Socket } from "socket.io";
import {
  GameEndPayload,
  ClientRoomState,
  ClientToServerEvents,
  ClosenessLevel,
  FeedbackResult,
  GuessFeedback,
  InterServerEvents,
  NumberRange,
  PlayerSlot,
  PublicRoomState,
  ServerToClientEvents,
  SocketData
} from "../types";

type TypedServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

interface RoomState {
  roomId: string;
  rangeMax: NumberRange;
  gameStatus: "waiting" | "playing" | "finished";
  players: Partial<Record<PlayerSlot, string>>;
  numbers: Partial<Record<PlayerSlot, number>>;
  currentTurn: PlayerSlot | null;
  winner: PlayerSlot | null;
  feedbackLog: GuessFeedback[];
  turnExpiresAt: number | null;
  rematchVotes: Set<PlayerSlot>;
  disconnectMessage: string | null;
  turnTimer?: NodeJS.Timeout;
}

const TURN_DURATION_MS = 12_000;
const FEEDBACK_DELAY_MS = 800;
const REACTIONS = ["\u{1F525}", "\u{1F60E}", "\u{1F92F}", "\u{1F3AF}", "\u{1F440}", "\u{26A1}"];

export class GameManager {
  private io?: TypedServer;
  private readonly rooms = new Map<string, RoomState>();

  attach(io: TypedServer) {
    this.io = io;
  }

  registerSocket(socket: TypedSocket) {
    socket.on("room:create", ({ rangeMax }) => {
      const room = this.createRoom(rangeMax);
      this.joinRoom(socket, room.roomId);
    });

    socket.on("room:join", ({ roomId }) => {
      this.joinRoom(socket, roomId.toUpperCase());
    });

    socket.on("room:auto-match", ({ rangeMax }) => {
      const waitingRoom = Array.from(this.rooms.values()).find(
        (room) => room.gameStatus === "waiting" && room.rangeMax === rangeMax && !room.players.B
      );

      if (waitingRoom) {
        this.joinRoom(socket, waitingRoom.roomId);
        return;
      }

      const room = this.createRoom(rangeMax);
      this.joinRoom(socket, room.roomId);
    });

    socket.on("room:leave", ({ roomId }) => {
      this.leaveRoom(socket, roomId, false);
      socket.emit("room:left");
    });

    socket.on("game:guess", async ({ roomId, guess }) => {
      const room = this.rooms.get(roomId);
      const slot = socket.data.slot;

      if (!room || !slot) {
        this.emitError(socket, "Room not found.");
        return;
      }

      if (room.gameStatus !== "playing") {
        this.emitError(socket, "The game is not active.");
        return;
      }

      if (room.currentTurn !== slot) {
        this.emitError(socket, "Wait for your turn.");
        return;
      }

      if (!Number.isInteger(guess) || guess < 1 || guess > room.rangeMax) {
        this.emitError(socket, `Guess must be between 1 and ${room.rangeMax}.`);
        return;
      }

      const targetSlot = slot === "A" ? "B" : "A";
      const targetNumber = room.numbers[targetSlot];

      if (!targetNumber) {
        this.emitError(socket, "Opponent is not ready.");
        return;
      }

      this.clearTurnTimer(room);
      await this.delay(FEEDBACK_DELAY_MS);

      const result = this.compareGuess(guess, targetNumber);
      const closeness = this.getCloseness(guess, targetNumber, room.rangeMax);
      const feedback: GuessFeedback = {
        guess,
        result,
        closeness,
        by: slot,
        target: targetSlot,
        createdAt: Date.now()
      };

      room.feedbackLog = [feedback, ...room.feedbackLog].slice(0, 12);
      room.disconnectMessage = null;

      if (result === "correct") {
        room.gameStatus = "finished";
        room.winner = slot;
        room.currentTurn = null;
        room.turnExpiresAt = null;
        this.emitGameEnd(room, "guessed-correctly");
      } else {
        room.currentTurn = targetSlot;
        room.turnExpiresAt = Date.now() + TURN_DURATION_MS;
        this.scheduleTurnTimeout(room);
      }

      this.broadcastRoom(room.roomId);
    });

    socket.on("game:restart", ({ roomId }) => {
      const room = this.rooms.get(roomId);
      const slot = socket.data.slot;

      if (!room || !slot) {
        this.emitError(socket, "Room not found.");
        return;
      }

      room.rematchVotes.add(slot);

      if (room.rematchVotes.size === 2) {
        this.restartRoom(room);
      }

      this.broadcastRoom(room.roomId);
    });

    socket.on("room:reaction", ({ roomId, emoji }) => {
      const room = this.rooms.get(roomId);
      const slot = socket.data.slot;

      if (!room || !slot || !REACTIONS.includes(emoji)) {
        return;
      }

      this.io?.to(roomId).emit("room:reaction", {
        emoji,
        by: slot,
        createdAt: Date.now()
      });
    });

    socket.on("disconnect", () => {
      this.handleDisconnect(socket);
    });
  }

  private createRoom(rangeMax: NumberRange) {
    const roomId = this.generateRoomCode();
    const room: RoomState = {
      roomId,
      rangeMax,
      gameStatus: "waiting",
      players: {},
      numbers: {},
      currentTurn: null,
      winner: null,
      feedbackLog: [],
      turnExpiresAt: null,
      rematchVotes: new Set<PlayerSlot>(),
      disconnectMessage: null
    };

    this.rooms.set(roomId, room);
    return room;
  }

  private joinRoom(socket: TypedSocket, roomId: string) {
    const room = this.rooms.get(roomId);

    if (!room) {
      this.emitError(socket, "Room code not found.");
      return;
    }

    const openSlot = !room.players.A ? "A" : !room.players.B ? "B" : null;

    if (!openSlot) {
      this.emitError(socket, "Room is full.");
      return;
    }

    socket.data.roomId = roomId;
    socket.data.slot = openSlot;
    room.players[openSlot] = socket.id;
    room.rematchVotes.delete(openSlot);
    room.disconnectMessage = null;

    void socket.join(roomId);
    socket.emit("room:joined", { roomId, mySlot: openSlot });

    if (room.players.A && room.players.B) {
      this.startRoom(room);
    }

    this.broadcastRoom(roomId);
  }

  private startRoom(room: RoomState) {
    room.gameStatus = "playing";
    room.numbers = {
      A: this.randomNumber(room.rangeMax),
      B: this.randomNumber(room.rangeMax)
    };
    room.currentTurn = Math.random() > 0.5 ? "A" : "B";
    room.winner = null;
    room.feedbackLog = [];
    room.turnExpiresAt = Date.now() + TURN_DURATION_MS;
    room.rematchVotes.clear();
    room.disconnectMessage = null;
    this.scheduleTurnTimeout(room);
  }

  private restartRoom(room: RoomState) {
    this.clearTurnTimer(room);
    this.startRoom(room);
  }

  private scheduleTurnTimeout(room: RoomState) {
    this.clearTurnTimer(room);

    room.turnTimer = setTimeout(() => {
      if (room.gameStatus !== "playing" || !room.currentTurn) {
        return;
      }

      const expiredSlot = room.currentTurn;
      const timeoutFeedback: GuessFeedback = {
        guess: -1,
        result: "higher",
        closeness: "far",
        by: expiredSlot,
        target: expiredSlot === "A" ? "B" : "A",
        createdAt: Date.now()
      };

      room.currentTurn = expiredSlot === "A" ? "B" : "A";
      room.turnExpiresAt = Date.now() + TURN_DURATION_MS;
      room.feedbackLog = [timeoutFeedback, ...room.feedbackLog].slice(0, 12);
      room.disconnectMessage = `Player ${expiredSlot} ran out of time. Turn passed.`;
      this.scheduleTurnTimeout(room);
      this.broadcastRoom(room.roomId);
    }, TURN_DURATION_MS);
  }

  private clearTurnTimer(room: RoomState) {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = undefined;
    }
  }

  private handleDisconnect(socket: TypedSocket) {
    const roomId = socket.data.roomId;

    if (!roomId) {
      return;
    }

    this.leaveRoom(socket, roomId, true);
  }

  private broadcastRoom(roomId: string) {
    const room = this.rooms.get(roomId);
    const io = this.io;

    if (!room || !io) {
      return;
    }

    (["A", "B"] as PlayerSlot[]).forEach((slot) => {
      const socketId = room.players[slot];

      if (!socketId) {
        return;
      }

      io.to(socketId).emit("room:update", this.toClientState(room, socketId, slot));
    });
  }

  private toClientState(room: RoomState, socketId: string, mySlot: PlayerSlot): ClientRoomState {
    const publicState: PublicRoomState = {
      roomId: room.roomId,
      gameStatus: room.gameStatus,
      currentTurn: room.currentTurn,
      rangeMax: room.rangeMax,
      players: (["A", "B"] as PlayerSlot[]).map((slot) => ({
        id: room.players[slot] ?? `${room.roomId}-${slot}`,
        slot,
        connected: Boolean(room.players[slot])
      })),
      winner: room.winner,
      feedbackLog: room.feedbackLog,
      turnExpiresAt: room.turnExpiresAt,
      rematchVotes: Array.from(room.rematchVotes),
      disconnectMessage: room.disconnectMessage
    };

    return {
      ...publicState,
      mySlot,
      mySocketId: socketId,
      myNumber: room.numbers[mySlot] ?? null,
      canGuess: room.gameStatus === "playing" && room.currentTurn === mySlot
    };
  }

  private emitGameEnd(room: RoomState, reason: GameEndPayload["reason"]) {
    const io = this.io;

    if (!io) {
      return;
    }

    const endedAt = Date.now();
    const winner = reason === "guessed-correctly" ? room.winner : null;
    const loser =
      reason === "guessed-correctly" && room.winner
        ? room.winner === "A"
          ? "B"
          : "A"
        : null;

    (["A", "B"] as PlayerSlot[]).forEach((slot) => {
      const socketId = room.players[slot];

      if (!socketId) {
        return;
      }

      const opponentSlot = slot === "A" ? "B" : "A";
      io.to(socketId).emit("game:end", {
        roomId: room.roomId,
        reason,
        winner,
        loser,
        yourNumber: room.numbers[slot] ?? null,
        opponentNumber: room.numbers[opponentSlot] ?? null,
        endedAt
      });
    });
  }

  private leaveRoom(socket: TypedSocket, roomId: string, dueToDisconnect: boolean) {
    const slot = socket.data.slot;

    if (!slot) {
      return;
    }

    const room = this.rooms.get(roomId);

    if (!room) {
      socket.data.roomId = undefined;
      socket.data.slot = undefined;
      return;
    }

    const wasPlaying = room.gameStatus === "playing";
    const opponentSlot = slot === "A" ? "B" : "A";
    const opponentSocketId = room.players[opponentSlot];

    room.players[slot] = undefined;
    room.rematchVotes.delete(slot);
    socket.data.roomId = undefined;
    socket.data.slot = undefined;
    void socket.leave(roomId);

    if (!room.players.A && !room.players.B) {
      this.clearTurnTimer(room);
      this.rooms.delete(roomId);
      return;
    }

    if (wasPlaying && opponentSocketId) {
      room.gameStatus = "finished";
      room.currentTurn = null;
      room.turnExpiresAt = null;
      room.winner = null;
      room.disconnectMessage = `Player ${slot} ${dueToDisconnect ? "disconnected" : "left the room"}.`;
      this.clearTurnTimer(room);
      this.emitGameEnd(room, "opponent-left");
      this.broadcastRoom(roomId);
      return;
    }

    room.disconnectMessage = `Player ${slot} ${dueToDisconnect ? "disconnected" : "left the room"}.`;
    room.gameStatus = "waiting";
    room.currentTurn = null;
    room.turnExpiresAt = null;
    room.winner = null;
    room.numbers = {};
    room.feedbackLog = [];
    this.clearTurnTimer(room);
    this.broadcastRoom(roomId);
  }

  private emitError(socket: TypedSocket, message: string) {
    socket.emit("room:error", { message });
  }

  private compareGuess(guess: number, targetNumber: number): FeedbackResult {
    if (guess === targetNumber) {
      return "correct";
    }

    return guess < targetNumber ? "higher" : "lower";
  }

  private getCloseness(guess: number, targetNumber: number, rangeMax: NumberRange): ClosenessLevel {
    const distance = Math.abs(guess - targetNumber);
    const veryCloseThreshold = rangeMax === 10 ? 1 : 5;
    const closeThreshold = rangeMax === 10 ? 3 : 15;

    if (distance <= veryCloseThreshold) {
      return "very close";
    }

    if (distance <= closeThreshold) {
      return "close";
    }

    return "far";
  }

  private randomNumber(max: NumberRange) {
    return Math.floor(Math.random() * max) + 1;
  }

  private generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let value = "";

    for (let index = 0; index < 5; index += 1) {
      value += chars[Math.floor(Math.random() * chars.length)];
    }

    if (this.rooms.has(value)) {
      return this.generateRoomCode();
    }

    return value;
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
