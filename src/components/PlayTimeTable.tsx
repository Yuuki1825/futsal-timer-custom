import { useMemo } from 'react';
import { useMatch } from '../state/MatchContext';
import { deriveStints, totalSecondsByPlayer } from '../lib/derive';
import { secondsToMMSS } from '../lib/format';
import type { MatchData, Player } from '../types';

export function PlayTimeTable({ match: matchProp }: { match?: MatchData } = {}) {
  const ctx = useMatch();
  const match = matchProp ?? ctx.match;
  const stints = useMemo(
    () => deriveStints(match.events, match.halfSeconds),
    [match.events, match.halfSeconds]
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

  const rows = useMemo(() => {
    const data = match.players.map((p: Player) => ({
      player: p,
      total: totals.get(p.id) ?? 0,
      firstHalf: stints
        .filter((s) => s.playerId === p.id && s.half === 1)
        .reduce((acc, s) => {
          const end =
            s.endRemaining !== null
              ? s.endRemaining
              : match.currentHalf === 1 && match.currentRemainingSeconds !== null
                ? match.currentRemainingSeconds
                : s.startRemaining;
          return acc + Math.max(0, s.startRemaining - end);
        }, 0),
      secondHalf: stints
        .filter((s) => s.playerId === p.id && s.half === 2)
        .reduce((acc, s) => {
          const end =
            s.endRemaining !== null
              ? s.endRemaining
              : match.currentHalf === 2 && match.currentRemainingSeconds !== null
                ? match.currentRemainingSeconds
                : s.startRemaining;
          return acc + Math.max(0, s.startRemaining - end);
        }, 0),
    }));
    data.sort((a, b) => b.total - a.total || a.player.number - b.player.number);
    return data;
  }, [match.players, stints, totals, match.currentHalf, match.currentRemainingSeconds]);

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted py-4 text-center">選手がいません</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted border-b border-line">
            <th className="py-2 font-medium">選手</th>
            <th className="py-2 font-medium font-mono text-right pr-3">前半</th>
            <th className="py-2 font-medium font-mono text-right pr-3">後半</th>
            <th className="py-2 font-medium font-mono text-right">合計</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ player, total, firstHalf, secondHalf }) => (
            <tr key={player.id} className="border-b border-line/70 last:border-b-0">
              <td className="py-2.5">
                <span className="font-mono text-xs text-muted mr-2">
                  #{player.number}
                </span>
                {player.name}
              </td>
              <td className="py-2.5 font-mono text-right pr-3">
                {firstHalf > 0 ? secondsToMMSS(firstHalf) : '—'}
              </td>
              <td className="py-2.5 font-mono text-right pr-3">
                {secondHalf > 0 ? secondsToMMSS(secondHalf) : '—'}
              </td>
              <td className="py-2.5 font-mono text-right font-medium">
                {secondsToMMSS(total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
