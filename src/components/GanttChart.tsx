import { useMemo } from 'react';
import { useMatch } from '../state/MatchContext';
import { deriveStints, totalSecondsByPlayer } from '../lib/derive';
import { secondsToMMSS } from '../lib/format';
import type { Half, MatchData, Stint } from '../types';

export function GanttChart({ match: matchProp }: { match?: MatchData } = {}) {
  const ctx = useMatch();
  const match = matchProp ?? ctx.match;
  const halfSeconds = match.halfSeconds;
  const stints = useMemo(
    () => deriveStints(match.events, halfSeconds),
    [match.events, halfSeconds]
  );
  const totals = useMemo(
    () =>
      totalSecondsByPlayer(
        stints,
        match.currentHalf,
        match.currentRemainingSeconds
      ),
    [stints, match.currentHalf, match.currentRemainingSeconds]
  );

  const sortedPlayers = useMemo(
    () => [...match.players].sort((a, b) => a.number - b.number),
    [match.players]
  );

  if (sortedPlayers.length === 0) {
    return (
      <p className="text-sm text-muted py-4 text-center">選手がいません</p>
    );
  }

  if (match.events.length === 0) {
    return (
      <p className="text-sm text-muted py-4 text-center">
        まだ試合が始まっていません
      </p>
    );
  }

  const stintsByPlayer = new Map<string, Stint[]>();
  for (const st of stints) {
    const arr = stintsByPlayer.get(st.playerId) ?? [];
    arr.push(st);
    stintsByPlayer.set(st.playerId, arr);
  }

  return (
    <div className="overflow-x-auto -mx-2 sm:mx-0">
      <div className="min-w-[640px] px-2">
        <TimeAxis halfSeconds={halfSeconds} />
        <ul className="mt-1 space-y-1">
          {sortedPlayers.map((p) => {
            const playerStints = stintsByPlayer.get(p.id) ?? [];
            const total = totals.get(p.id) ?? 0;
            return (
              <li key={p.id} className="flex items-center gap-3">
                <div className="w-32 shrink-0 flex items-center gap-2 text-sm">
                  <span className="font-mono text-xs text-muted w-7 text-right">
                    #{p.number}
                  </span>
                  <span className="truncate flex-1">{p.name}</span>
                  <span className="text-xs text-muted font-mono">
                    {secondsToMMSS(total)}
                  </span>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <HalfTrack
                    half={1}
                    stints={playerStints}
                    currentHalf={match.currentHalf}
                    currentRemaining={match.currentRemainingSeconds}
                    halfSeconds={halfSeconds}
                  />
                  <HalfTrack
                    half={2}
                    stints={playerStints}
                    currentHalf={match.currentHalf}
                    currentRemaining={match.currentRemainingSeconds}
                    halfSeconds={halfSeconds}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex items-center gap-4 text-xs text-muted">
          <Legend color="bg-accent" label="出場済み区間" />
          <Legend color="bg-accent/50" striped label="出場中（暫定）" />
        </div>
      </div>
    </div>
  );
}

function TimeAxis({ halfSeconds }: { halfSeconds: number }) {
  return (
    <div className="flex items-center gap-3 text-[10px] text-muted">
      <div className="w-32 shrink-0" />
      <div className="flex-1 grid grid-cols-2 gap-2">
        <HalfAxisLabel half={1} halfSeconds={halfSeconds} />
        <HalfAxisLabel half={2} halfSeconds={halfSeconds} />
      </div>
    </div>
  );
}

function HalfAxisLabel({
  half,
  halfSeconds,
}: {
  half: Half;
  halfSeconds: number;
}) {
  return (
    <div>
      <div className="text-center text-[11px] font-medium text-ink/70 mb-0.5">
        {half === 1 ? '前半' : '後半'}
      </div>
      <div className="relative h-3 border-b border-line">
        <span className="absolute left-0 top-0">{secondsToMMSS(halfSeconds)}</span>
        <span className="absolute left-1/4 top-0">{secondsToMMSS(halfSeconds * 0.75)}</span>
        <span className="absolute left-1/2 -translate-x-1/2 top-0">
          {secondsToMMSS(halfSeconds * 0.5)}
        </span>
        <span className="absolute left-3/4 top-0">{secondsToMMSS(halfSeconds * 0.25)}</span>
        <span className="absolute right-0 top-0">0:00</span>
      </div>
    </div>
  );
}

function HalfTrack({
  half,
  stints,
  currentHalf,
  currentRemaining,
  halfSeconds,
}: {
  half: Half;
  stints: Stint[];
  currentHalf: Half | null;
  currentRemaining: number | null;
  halfSeconds: number;
}) {
  const halfStints = stints.filter((s) => s.half === half);
  return (
    <div className="relative h-7 rounded-md bg-canvas border border-line overflow-hidden">
      {halfStints.map((s, i) => {
        const startFrac = (halfSeconds - s.startRemaining) / halfSeconds;
        let endFrac: number;
        let ongoing = false;
        if (s.endRemaining !== null) {
          endFrac = (halfSeconds - s.endRemaining) / halfSeconds;
        } else if (currentHalf === s.half && currentRemaining !== null) {
          endFrac = (halfSeconds - currentRemaining) / halfSeconds;
          ongoing = true;
        } else {
          endFrac = startFrac;
          ongoing = true;
        }
        const left = `${Math.max(0, startFrac) * 100}%`;
        const width = `${Math.max(0.5, (endFrac - startFrac) * 100)}%`;
        return (
          <span
            key={i}
            className={[
              'absolute top-0 bottom-0 rounded-sm',
              ongoing ? 'bg-accent/50 stripe' : 'bg-accent',
            ].join(' ')}
            style={{ left, width }}
            title={`${secondsToMMSS(s.startRemaining)} → ${
              s.endRemaining === null
                ? ongoing
                  ? '出場中'
                  : '—'
                : secondsToMMSS(s.endRemaining)
            }`}
          />
        );
      })}
    </div>
  );
}

function Legend({
  color,
  label,
  striped,
}: {
  color: string;
  label: string;
  striped?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={[
          'inline-block w-4 h-3 rounded-sm',
          color,
          striped ? 'stripe' : '',
        ].join(' ')}
      />
      <span>{label}</span>
    </span>
  );
}
