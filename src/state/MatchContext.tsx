import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import type { Dispatch, ReactNode } from 'react';
import { loadMatch, saveMatch } from '../lib/storage';
import type { Match, Phase } from '../types';
import { Action, initialMatch, reducer } from './reducer';

type Ctx = {
  match: Match;
  dispatch: Dispatch<Action>;
  phase: Phase;
};

const MatchContext = createContext<Ctx | null>(null);

function derivePhase(match: Match): Phase {
  const events = match.events;
  const last = events[events.length - 1];
  if (!last) {
    return 'roster';
  }
  if (last.type === 'startHalf' && last.half === 1) return 'firstHalf';
  if (last.type === 'sub' && last.half === 1) return 'firstHalf';
  if (last.type === 'endHalf' && last.half === 1) return 'halftime';
  if (last.type === 'startHalf' && last.half === 2) return 'secondHalf';
  if (last.type === 'sub' && last.half === 2) return 'secondHalf';
  if (last.type === 'endHalf' && last.half === 2) return 'finished';
  return 'roster';
}

export function MatchProvider({ children }: { children: ReactNode }) {
  const [match, dispatch] = useReducer(reducer, undefined as unknown as Match, () => {
    const stored = loadMatch();
    return stored ?? initialMatch;
  });

  useEffect(() => {
    saveMatch(match);
  }, [match]);

  const phase = useMemo(() => derivePhase(match), [match]);

  const value = useMemo<Ctx>(() => ({ match, dispatch, phase }), [match, phase]);

  return <MatchContext.Provider value={value}>{children}</MatchContext.Provider>;
}

export function useMatch(): Ctx {
  const ctx = useContext(MatchContext);
  if (!ctx) throw new Error('useMatch must be used inside MatchProvider');
  return ctx;
}
