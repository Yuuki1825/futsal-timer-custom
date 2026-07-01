import { DEFAULT_HALF_SECONDS } from '../types';
import type { GameEvent, Half, Stint } from '../types';

export function deriveStints(
  events: GameEvent[],
  halfSeconds: number = DEFAULT_HALF_SECONDS
): Stint[] {
  const stints: Stint[] = [];
  // Map of playerId -> index in stints[] for the currently-open stint
  const open = new Map<string, number>();

  for (const ev of events) {
    if (ev.type === 'startHalf') {
      // Any leftover open stints (shouldn't happen if events are well-formed) close at 0
      for (const [pid, idx] of open) {
        if (stints[idx].endRemaining === null) {
          stints[idx].endRemaining = 0;
        }
        open.delete(pid);
      }
      for (const pid of ev.starters) {
        const stint: Stint = {
          playerId: pid,
          half: ev.half,
          startRemaining: halfSeconds,
          endRemaining: null,
        };
        stints.push(stint);
        open.set(pid, stints.length - 1);
      }
    } else if (ev.type === 'sub') {
      for (const pid of ev.outIds) {
        const idx = open.get(pid);
        if (idx !== undefined) {
          stints[idx].endRemaining = ev.remainingSeconds;
          open.delete(pid);
        }
      }
      for (const pid of ev.inIds) {
        const stint: Stint = {
          playerId: pid,
          half: ev.half,
          startRemaining: ev.remainingSeconds,
          endRemaining: null,
        };
        stints.push(stint);
        open.set(pid, stints.length - 1);
      }
    } else if (ev.type === 'endHalf') {
      for (const [pid, idx] of open) {
        stints[idx].endRemaining = 0;
        open.delete(pid);
      }
    }
  }

  return stints;
}

export function onPitchIds(events: GameEvent[]): Set<string> {
  const set = new Set<string>();
  for (const ev of events) {
    if (ev.type === 'startHalf') {
      set.clear();
      ev.starters.forEach((id) => set.add(id));
    } else if (ev.type === 'sub') {
      ev.outIds.forEach((id) => set.delete(id));
      ev.inIds.forEach((id) => set.add(id));
    } else if (ev.type === 'endHalf') {
      set.clear();
    }
  }
  return set;
}

export type CurrentStintInfo = {
  half: Half;
  startRemaining: number;
};

export function currentStintStartByPlayer(
  events: GameEvent[],
  halfSeconds: number = DEFAULT_HALF_SECONDS
): Map<string, CurrentStintInfo> {
  const map = new Map<string, CurrentStintInfo>();
  for (const ev of events) {
    if (ev.type === 'startHalf') {
      map.clear();
      for (const pid of ev.starters) {
        map.set(pid, { half: ev.half, startRemaining: halfSeconds });
      }
    } else if (ev.type === 'sub') {
      for (const pid of ev.outIds) map.delete(pid);
      for (const pid of ev.inIds) {
        map.set(pid, { half: ev.half, startRemaining: ev.remainingSeconds });
      }
    } else if (ev.type === 'endHalf') {
      map.clear();
    }
  }
  return map;
}

/**
 * Returns total elapsed seconds on pitch for each player.
 * For ongoing stints (no endRemaining), uses currentRemainingSeconds if the
 * stint's half matches currentHalf; otherwise treats them as "0 elapsed so far".
 */
export function totalSecondsByPlayer(
  stints: Stint[],
  currentHalf: Half | null,
  currentRemaining: number | null
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const st of stints) {
    let elapsed: number;
    if (st.endRemaining !== null) {
      elapsed = st.startRemaining - st.endRemaining;
    } else if (currentHalf === st.half && currentRemaining !== null) {
      elapsed = Math.max(0, st.startRemaining - currentRemaining);
    } else {
      elapsed = 0;
    }
    totals.set(st.playerId, (totals.get(st.playerId) ?? 0) + elapsed);
  }
  return totals;
}

export function lastEventOfHalf(
  events: GameEvent[],
  half: Half
): GameEvent | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].half === half) return events[i];
  }
  return undefined;
}

export function lastRemainingInHalf(
  events: GameEvent[],
  half: Half,
  halfSeconds: number = DEFAULT_HALF_SECONDS
): number {
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    if (ev.half !== half) continue;
    if (ev.type === 'sub') return ev.remainingSeconds;
    if (ev.type === 'startHalf') return halfSeconds;
    if (ev.type === 'endHalf') return 0;
  }
  return halfSeconds;
}
