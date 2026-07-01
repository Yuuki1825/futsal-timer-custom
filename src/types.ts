export type PlayerRole = 'GK' | 'FP';

export type Player = {
  id: string;
  name: string;
  number: number;
  role: PlayerRole;
};

export type Half = 1 | 2;

export type StartHalfEvent = {
  id: string;
  type: 'startHalf';
  half: Half;
  starters: string[];
  ts: number;
};

export type SubEvent = {
  id: string;
  type: 'sub';
  half: Half;
  remainingSeconds: number;
  outIds: string[];
  inIds: string[];
  ts: number;
};

export type EndHalfEvent = {
  id: string;
  type: 'endHalf';
  half: Half;
  ts: number;
};

export type GameEvent = StartHalfEvent | SubEvent | EndHalfEvent;

export type ArchivedMatch = {
  id: string;
  startedAt: number;
  endedAt: number;
  label: string;
  players: Player[];
  events: GameEvent[];
  /** Seconds per half this match was played with. */
  halfSeconds: number;
};

export type MatchData = {
  players: Player[];
  events: GameEvent[];
  currentHalf: Half | null;
  currentRemainingSeconds: number | null;
  /** Seconds per half (configurable before kickoff). */
  halfSeconds: number;
};

export type Match = {
  players: Player[];
  events: GameEvent[];
  currentRemainingSeconds: number | null;
  currentHalf: Half | null;
  /** Seconds per half, chosen on the pre-match screen (default 20:00). */
  halfSeconds: number;
  label: string;
  archive: ArchivedMatch[];
};

export type Stint = {
  playerId: string;
  half: Half;
  startRemaining: number;
  endRemaining: number | null;
};

export type Phase =
  | 'roster'
  | 'preFirstHalf'
  | 'firstHalf'
  | 'halftime'
  | 'preSecondHalf'
  | 'secondHalf'
  | 'finished';

/** Default seconds per half (20 minutes) used when nothing else is set. */
export const DEFAULT_HALF_SECONDS = 1200;

/** Allowed range for the configurable half length, in minutes. */
export const MIN_HALF_MINUTES = 1;
export const MAX_HALF_MINUTES = 60;
