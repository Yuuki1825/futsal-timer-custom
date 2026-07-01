import { describe, expect, it } from 'vitest';
import {
  currentStintStartByPlayer,
  deriveStints,
  onPitchIds,
  totalSecondsByPlayer,
} from './derive';
import type { GameEvent } from '../types';

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

function startHalf(half: 1 | 2, starters: string[]): GameEvent {
  return { id: 's' + half, type: 'startHalf', half, starters, ts: 0 };
}
function sub(
  half: 1 | 2,
  remaining: number,
  outIds: string[],
  inIds: string[]
): GameEvent {
  return {
    id: 'sub' + remaining,
    type: 'sub',
    half,
    remainingSeconds: remaining,
    outIds,
    inIds,
    ts: 0,
  };
}
function endHalf(half: 1 | 2): GameEvent {
  return { id: 'e' + half, type: 'endHalf', half, ts: 0 };
}

describe('derive', () => {
  it('starts the first half with 5 stints', () => {
    const events = [startHalf(1, ids.slice(0, 5))];
    const stints = deriveStints(events);
    expect(stints).toHaveLength(5);
    expect(stints.every((s) => s.startRemaining === 1200 && s.endRemaining === null)).toBe(true);
    expect(onPitchIds(events)).toEqual(new Set(ids.slice(0, 5)));
  });

  it('handles a single substitution', () => {
    const events = [
      startHalf(1, ids.slice(0, 5)),
      sub(1, 18 * 60 + 30, ['a'], ['f']),
    ];
    const stints = deriveStints(events);
    expect(stints).toHaveLength(6);
    const aStint = stints.find((s) => s.playerId === 'a')!;
    expect(aStint.endRemaining).toBe(18 * 60 + 30);
    expect(onPitchIds(events).has('a')).toBe(false);
    expect(onPitchIds(events).has('f')).toBe(true);
  });

  it('totals correctly with ongoing stint and current timer snapshot', () => {
    const events = [
      startHalf(1, ['a', 'b', 'c', 'd', 'e']),
      sub(1, 18 * 60, ['a'], ['f']),
    ];
    const stints = deriveStints(events);
    // currentRemaining = 15:00 in 1st half
    const totals = totalSecondsByPlayer(stints, 1, 15 * 60);
    expect(totals.get('a')).toBe(2 * 60); // played 20:00 -> 18:00
    expect(totals.get('b')).toBe(5 * 60); // still on, 20:00 -> 15:00
    expect(totals.get('f')).toBe(3 * 60); // came in at 18:00, current 15:00
  });

  it('endHalf closes all open stints at 0', () => {
    const events = [
      startHalf(1, ['a', 'b', 'c', 'd', 'e']),
      endHalf(1),
    ];
    const stints = deriveStints(events);
    expect(stints.every((s) => s.endRemaining === 0)).toBe(true);
    const totals = totalSecondsByPlayer(stints, null, null);
    expect(totals.get('a')).toBe(20 * 60);
  });

  it('second half restarts stints', () => {
    const events = [
      startHalf(1, ['a', 'b', 'c', 'd', 'e']),
      endHalf(1),
      startHalf(2, ['a', 'b', 'c', 'f', 'g']),
    ];
    const stints = deriveStints(events);
    expect(stints).toHaveLength(10);
    const totals = totalSecondsByPlayer(stints, 2, 20 * 60);
    expect(totals.get('a')).toBe(20 * 60); // full first half + 0 of second so far
    expect(totals.get('d')).toBe(20 * 60); // played 1st half only
    expect(totals.get('f')).toBe(0); // just came on at 20:00 of 2H
  });

  it('currentStintStartByPlayer reflects the most recent stint start', () => {
    const events = [
      startHalf(1, ['a', 'b', 'c', 'd', 'e']),
      sub(1, 17 * 60, ['a'], ['f']),
    ];
    const map = currentStintStartByPlayer(events);
    expect(map.get('f')).toEqual({ half: 1, startRemaining: 17 * 60 });
    expect(map.get('a')).toBeUndefined();
    expect(map.get('b')).toEqual({ half: 1, startRemaining: 1200 });
  });

  it('handles multiple simultaneous substitutions', () => {
    const events = [
      startHalf(1, ['a', 'b', 'c', 'd', 'e']),
      sub(1, 10 * 60, ['a', 'b'], ['f', 'g']),
    ];
    const stints = deriveStints(events);
    expect(stints).toHaveLength(7);
    const onPitch = onPitchIds(events);
    expect(onPitch).toEqual(new Set(['c', 'd', 'e', 'f', 'g']));
  });

  it('respects a custom half length (e.g. 15-minute halves)', () => {
    const HALF = 15 * 60;
    const events = [
      startHalf(1, ['a', 'b', 'c', 'd', 'e']),
      sub(1, 12 * 60, ['a'], ['f']),
    ];
    const stints = deriveStints(events, HALF);
    // Starters begin their stint at the custom 15:00, not the default 20:00
    expect(stints.every((s) => s.startRemaining <= HALF)).toBe(true);
    const bStint = stints.find((s) => s.playerId === 'b')!;
    expect(bStint.startRemaining).toBe(HALF);

    // 'a' played 15:00 -> 12:00 = 3:00 before being subbed off
    const totals = totalSecondsByPlayer(stints, 1, 12 * 60);
    expect(totals.get('a')).toBe(3 * 60);

    // Current stint start reflects the custom half length too
    const map = currentStintStartByPlayer(events, HALF);
    expect(map.get('b')).toEqual({ half: 1, startRemaining: HALF });
    expect(map.get('f')).toEqual({ half: 1, startRemaining: 12 * 60 });
  });
});
