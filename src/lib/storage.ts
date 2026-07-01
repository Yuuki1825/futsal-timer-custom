import { DEFAULT_HALF_SECONDS } from '../types';
import type { Match } from '../types';

const KEY = 'futsal-time-manager:v1';

export function loadMatch(): Match | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.players) || !Array.isArray(parsed.events)) return null;
    if (!Array.isArray(parsed.archive)) parsed.archive = [];
    if (typeof parsed.label !== 'string') parsed.label = '';
    // Backfill half length for data migrated from the fixed-20-min schema
    if (typeof parsed.halfSeconds !== 'number' || parsed.halfSeconds <= 0) {
      parsed.halfSeconds = DEFAULT_HALF_SECONDS;
    }
    // Backfill role for players migrated from pre-role schema
    for (const p of parsed.players) {
      if (p.role !== 'GK' && p.role !== 'FP') p.role = 'FP';
    }
    for (const a of parsed.archive) {
      if (typeof a.halfSeconds !== 'number' || a.halfSeconds <= 0) {
        a.halfSeconds = DEFAULT_HALF_SECONDS;
      }
      if (!Array.isArray(a.players)) continue;
      for (const p of a.players) {
        if (p.role !== 'GK' && p.role !== 'FP') p.role = 'FP';
      }
    }
    return parsed as Match;
  } catch {
    return null;
  }
}

export function saveMatch(match: Match): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(match));
  } catch {
    /* quota / private mode — ignore */
  }
}

export function clearStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
