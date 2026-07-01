import { newId } from '../lib/id';
import { DEFAULT_HALF_SECONDS } from '../types';
import type { ArchivedMatch, GameEvent, Half, Match, Player, PlayerRole } from '../types';

export type Action =
  | { type: 'addPlayer'; name: string; number: number; role: PlayerRole }
  | { type: 'updatePlayer'; id: string; name: string; number: number; role: PlayerRole }
  | { type: 'removePlayer'; id: string }
  | { type: 'setHalfSeconds'; halfSeconds: number }
  | { type: 'startHalf'; half: Half; starters: string[] }
  | { type: 'sub'; half: Half; remainingSeconds: number; outIds: string[]; inIds: string[] }
  | { type: 'endHalf'; half: Half }
  | { type: 'setCurrentTimer'; remainingSeconds: number | null }
  | { type: 'setLabel'; label: string }
  | { type: 'undoLastEvent' }
  | { type: 'resetMatch' }
  | { type: 'renameArchive'; id: string; label: string }
  | { type: 'deleteArchive'; id: string }
  | { type: 'replace'; match: Match };

export const initialMatch: Match = {
  players: [],
  events: [],
  currentRemainingSeconds: null,
  currentHalf: null,
  halfSeconds: DEFAULT_HALF_SECONDS,
  label: '',
  archive: [],
};

function defaultLabel(startedAt: number): string {
  const d = new Date(startedAt);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${mi} 試合`;
}

function appendEvent(match: Match, event: GameEvent): Match {
  return { ...match, events: [...match.events, event] };
}

export function reducer(state: Match, action: Action): Match {
  switch (action.type) {
    case 'addPlayer': {
      const trimmed = action.name.trim();
      if (!trimmed) return state;
      const player: Player = {
        id: newId(),
        name: trimmed,
        number: action.number,
        role: action.role,
      };
      return { ...state, players: [...state.players, player] };
    }
    case 'updatePlayer': {
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === action.id
            ? { ...p, name: action.name.trim() || p.name, number: action.number, role: action.role }
            : p
        ),
      };
    }
    case 'removePlayer': {
      // Don't remove a player who is referenced by any event — keep history sound.
      const referenced = state.events.some((ev) => {
        if (ev.type === 'startHalf') return ev.starters.includes(action.id);
        if (ev.type === 'sub') return ev.outIds.includes(action.id) || ev.inIds.includes(action.id);
        return false;
      });
      if (referenced) return state;
      return { ...state, players: state.players.filter((p) => p.id !== action.id) };
    }
    case 'setHalfSeconds': {
      // Only adjustable before kickoff — once events exist the length is locked
      // so derived stints / timelines stay consistent.
      if (state.events.length > 0) return state;
      if (!Number.isFinite(action.halfSeconds) || action.halfSeconds <= 0) return state;
      return { ...state, halfSeconds: Math.round(action.halfSeconds) };
    }
    case 'startHalf': {
      const ev: GameEvent = {
        id: newId(),
        type: 'startHalf',
        half: action.half,
        starters: [...action.starters],
        ts: Date.now(),
      };
      return {
        ...appendEvent(state, ev),
        currentHalf: action.half,
        currentRemainingSeconds: state.halfSeconds,
      };
    }
    case 'sub': {
      const ev: GameEvent = {
        id: newId(),
        type: 'sub',
        half: action.half,
        remainingSeconds: action.remainingSeconds,
        outIds: [...action.outIds],
        inIds: [...action.inIds],
        ts: Date.now(),
      };
      return {
        ...appendEvent(state, ev),
        currentRemainingSeconds: action.remainingSeconds,
      };
    }
    case 'endHalf': {
      const ev: GameEvent = {
        id: newId(),
        type: 'endHalf',
        half: action.half,
        ts: Date.now(),
      };
      return {
        ...appendEvent(state, ev),
        currentRemainingSeconds: 0,
      };
    }
    case 'setCurrentTimer': {
      return { ...state, currentRemainingSeconds: action.remainingSeconds };
    }
    case 'undoLastEvent': {
      if (state.events.length === 0) return state;
      const events = state.events.slice(0, -1);
      // Recompute currentHalf / timer snapshot from the new tail
      const last = events[events.length - 1];
      let currentHalf: Half | null = null;
      let currentRemaining: number | null = null;
      if (last) {
        if (last.type === 'startHalf') {
          currentHalf = last.half;
          currentRemaining = state.halfSeconds;
        } else if (last.type === 'sub') {
          currentHalf = last.half;
          currentRemaining = last.remainingSeconds;
        } else if (last.type === 'endHalf') {
          currentHalf = last.half;
          currentRemaining = 0;
        }
      }
      return { ...state, events, currentHalf, currentRemainingSeconds: currentRemaining };
    }
    case 'setLabel': {
      return { ...state, label: action.label };
    }
    case 'resetMatch': {
      let archive = state.archive;
      if (state.events.length > 0) {
        const startedAt = state.events[0].ts;
        const archived: ArchivedMatch = {
          id: newId(),
          startedAt,
          endedAt: Date.now(),
          label: state.label.trim() || defaultLabel(startedAt),
          players: state.players.map((p) => ({ ...p })),
          events: state.events.map((ev) => ({ ...ev })),
          halfSeconds: state.halfSeconds,
        };
        archive = [...archive, archived];
      }
      return {
        ...state,
        archive,
        events: [],
        currentHalf: null,
        currentRemainingSeconds: null,
        label: '',
      };
    }
    case 'renameArchive': {
      return {
        ...state,
        archive: state.archive.map((a) =>
          a.id === action.id ? { ...a, label: action.label.trim() || a.label } : a
        ),
      };
    }
    case 'deleteArchive': {
      return {
        ...state,
        archive: state.archive.filter((a) => a.id !== action.id),
      };
    }
    case 'replace': {
      return action.match;
    }
  }
}
