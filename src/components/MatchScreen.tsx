import { useMemo, useState } from 'react';
import { useMatch } from '../state/MatchContext';
import {
  currentStintStartByPlayer,
  deriveStints,
  onPitchIds,
  totalSecondsByPlayer,
} from '../lib/derive';
import { secondsToMMSS } from '../lib/format';
import type { Half, Player } from '../types';
import { GanttChart } from './GanttChart';
import { PlayTimeTable } from './PlayTimeTable';
import { SubActionBar } from './SubActionBar';

export function MatchScreen({ half }: { half: Half }) {
  const { match, dispatch } = useMatch();
  const [outIds, setOutIds] = useState<Set<string>>(new Set());
  const [inIds, setInIds] = useState<Set<string>>(new Set());
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const onPitch = useMemo(() => onPitchIds(match.events), [match.events]);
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
  const stintStarts = useMemo(
    () => currentStintStartByPlayer(match.events, match.halfSeconds),
    [match.events, match.halfSeconds]
  );

  const playersById = useMemo(() => {
    const m = new Map<string, Player>();
    match.players.forEach((p) => m.set(p.id, p));
    return m;
  }, [match.players]);

  const pitchPlayers = [...onPitch]
    .map((id) => playersById.get(id))
    .filter((p): p is Player => Boolean(p))
    .sort((a, b) => a.number - b.number);
  const benchPlayers = match.players
    .filter((p) => !onPitch.has(p.id))
    .sort((a, b) => a.number - b.number);

  const hasSelection = outIds.size > 0 || inIds.size > 0;

  function toggleOut(id: string) {
    setOutIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleIn(id: string) {
    setInIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function clearSelection() {
    setOutIds(new Set());
    setInIds(new Set());
  }

  function handleEnd() {
    dispatch({ type: 'endHalf', half });
    clearSelection();
    setShowEndConfirm(false);
  }

  return (
    <div className={['flex flex-col gap-4 p-4 max-w-4xl mx-auto w-full', hasSelection ? 'pb-44 sm:pb-32' : ''].join(' ')}>
      <section className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">
            ピッチ <span className="text-muted text-sm font-normal">({pitchPlayers.length}/5)</span>
          </h2>
          <p className="text-xs text-muted">タップで OUT に選択</p>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {pitchPlayers.map((p) => {
            const total = totals.get(p.id) ?? 0;
            const ss = stintStarts.get(p.id);
            const stintStart = ss ? secondsToMMSS(ss.startRemaining) : '—';
            const isOut = outIds.has(p.id);
            const isGK = p.role === 'GK';
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggleOut(p.id)}
                  className={[
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition text-left',
                    isOut
                      ? 'border-red-300 bg-red-50'
                      : isGK
                        ? 'border-yellow-300 bg-yellow-50 hover:bg-yellow-100'
                        : 'border-accent/30 bg-accent-soft hover:bg-accent-soft/70',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono',
                      isOut
                        ? 'bg-red-500 text-white'
                        : isGK
                          ? 'bg-yellow-200 text-yellow-900'
                          : 'bg-accent text-white',
                    ].join(' ')}
                  >
                    {p.number}
                  </span>
                  <span className="flex-1 text-sm font-medium flex items-center gap-2">
                    {p.name}
                    {isGK && !isOut && (
                      <span className="chip !bg-yellow-100 !text-yellow-800 !border-yellow-300">
                        GK
                      </span>
                    )}
                    {isOut && (
                      <span className="chip !bg-red-50 !text-red-600 !border-red-200">
                        OUT
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-muted text-right">
                    <div>累積 {secondsToMMSS(total)}</div>
                    <div className="font-mono">前回の交代 {stintStart}</div>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">
            ベンチ <span className="text-muted text-sm font-normal">({benchPlayers.length})</span>
          </h2>
          <p className="text-xs text-muted">タップで IN に選択</p>
        </div>
        {benchPlayers.length === 0 ? (
          <p className="text-sm text-muted py-3 text-center">ベンチに選手がいません</p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {benchPlayers.map((p) => {
              const total = totals.get(p.id) ?? 0;
              const isIn = inIds.has(p.id);
              const isGK = p.role === 'GK';
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => toggleIn(p.id)}
                    className={[
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition text-left',
                      isIn
                        ? 'border-accent bg-accent-soft'
                        : isGK
                          ? 'border-yellow-300 bg-yellow-50 hover:bg-yellow-100'
                          : 'border-line bg-white hover:bg-canvas',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono',
                        isIn
                          ? 'bg-accent text-white'
                          : isGK
                            ? 'bg-yellow-200 text-yellow-900'
                            : 'bg-canvas text-muted',
                      ].join(' ')}
                    >
                      {p.number}
                    </span>
                    <span className="flex-1 text-sm flex items-center gap-2">
                      {p.name}
                      {isGK && !isIn && (
                        <span className="chip !bg-yellow-100 !text-yellow-800 !border-yellow-300">
                          GK
                        </span>
                      )}
                      {isIn && (
                        <span className="chip !bg-accent-soft !text-accent !border-accent/30">
                          IN
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-muted">
                      累積 {secondsToMMSS(total)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="text-base font-semibold mb-3">出場タイムライン</h2>
        <GanttChart />
      </section>

      <section className="card p-5">
        <h2 className="text-base font-semibold mb-3">出場時間サマリー</h2>
        <PlayTimeTable />
      </section>

      <div className="flex justify-center pt-2">
        <button
          className="btn-danger !py-2.5 !px-5 text-sm"
          onClick={() => setShowEndConfirm(true)}
        >
          {half === 1 ? '前半を終了する' : '試合を終了する'}
        </button>
      </div>

      {hasSelection && (
        <SubActionBar
          half={half}
          outIds={outIds}
          inIds={inIds}
          onClear={clearSelection}
          onConfirmed={clearSelection}
        />
      )}

      {showEndConfirm && (
        <div className="fixed inset-0 z-40 bg-ink/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-sm p-5">
            <h3 className="text-base font-semibold mb-2">
              {half === 1 ? '前半を終了します' : '試合を終了します'}
            </h3>
            <p className="text-sm text-muted">
              ピッチ上の選手の出場区間が0:00で終端されます。
            </p>
            <div className="mt-4 flex gap-2">
              <button
                className="btn-ghost flex-1"
                onClick={() => setShowEndConfirm(false)}
              >
                キャンセル
              </button>
              <button className="btn-primary flex-1" onClick={handleEnd}>
                {half === 1 ? '前半終了' : '試合終了'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
