export type GameStatus = "waiting" | "playing" | "finished";
export type PlayerSlot = "A" | "B";
export type FeedbackResult = "higher" | "lower" | "correct";
export type ClosenessLevel = "far" | "close" | "very close";
export type NumberRange = 10 | 100;

export interface PlayerInfo {
  id: string;
  slot: PlayerSlot;
  connected: boolean;
}

export interface GuessFeedback {
  guess: number;
  result: FeedbackResult;
  closeness: ClosenessLevel;
  by: PlayerSlot;
  target: PlayerSlot;
  createdAt: number;
}

export interface PublicRoomState {
  roomId: string;
  gameStatus: GameStatus;
  currentTurn: PlayerSlot | null;
  rangeMax: NumberRange;
  players: PlayerInfo[];
  winner: PlayerSlot | null;
  feedbackLog: GuessFeedback[];
  turnExpiresAt: number | null;
  rematchVotes: PlayerSlot[];
  disconnectMessage: string | null;
}

export interface ClientRoomState extends PublicRoomState {
  mySlot: PlayerSlot;
  mySocketId: string;
  myNumber: number | null;
  canGuess: boolean;
}

export type GameEndReason = "guessed-correctly" | "opponent-left";

export interface GameEndPayload {
  roomId: string;
  reason: GameEndReason;
  winner: PlayerSlot | null;
  loser: PlayerSlot | null;
  yourNumber: number | null;
  opponentNumber: number | null;
  endedAt: number;
}

export interface JoinRoomPayload {
  roomId: string;
}

export interface CreateRoomPayload {
  rangeMax: NumberRange;
}

export interface GuessPayload {
  roomId: string;
  guess: number;
}

export interface ReactionPayload {
  roomId: string;
  emoji: string;
}

export interface RestartPayload {
  roomId: string;
}

export interface LeaveRoomPayload {
  roomId: string;
}

export interface RoomJoinedPayload {
  roomId: string;
  mySlot: PlayerSlot;
}

export interface ReactionEvent {
  emoji: string;
  by: PlayerSlot;
  createdAt: number;
}

export interface ErrorEvent {
  message: string;
}

export interface ServerToClientEvents {
  "room:joined": (payload: RoomJoinedPayload) => void;
  "room:left": () => void;
  "room:update": (state: ClientRoomState) => void;
  "room:reaction": (reaction: ReactionEvent) => void;
  "room:error": (error: ErrorEvent) => void;
  "game:end": (payload: GameEndPayload) => void;
}

export interface ClientToServerEvents {
  "room:create": (payload: CreateRoomPayload) => void;
  "room:join": (payload: JoinRoomPayload) => void;
  "room:auto-match": (payload: CreateRoomPayload) => void;
  "room:leave": (payload: LeaveRoomPayload) => void;
  "game:guess": (payload: GuessPayload) => void;
  "game:restart": (payload: RestartPayload) => void;
  "room:reaction": (payload: ReactionPayload) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  roomId?: string;
  slot?: PlayerSlot;
}
