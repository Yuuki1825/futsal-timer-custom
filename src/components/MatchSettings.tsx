import { useEffect, useState } from 'react';
import { useMatch } from '../state/MatchContext';
import { MAX_HALF_MINUTES, MIN_HALF_MINUTES } from '../types';

const PRESETS = [10, 12, 15, 20];

function clampMinutes(n: number): number {
  return Math.min(MAX_HALF_MINUTES, Math.max(MIN_HALF_MINUTES, Math.round(n)));
}

/**
 * Pre-match setting for how many minutes each half lasts.
 * Only shown/effective before kickoff — once the match starts the length is
 * locked so derived play-times stay consistent.
 */
export function MatchSettings() {
  const { match, dispatch } = useMatch();
  const currentMinutes = Math.round(match.halfSeconds / 60);
  const [draft, setDraft] = useState(String(currentMinutes));

  // Keep the field in sync if the stored value changes elsewhere (e.g. reset).
  useEffect(() => {
    setDraft(String(Math.round(match.halfSeconds / 60)));
  }, [match.halfSeconds]);

  function commit(value: string) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) {
      setDraft(String(currentMinutes));
      return;
    }
    const minutes = clampMinutes(n);
    setDraft(String(minutes));
    dispatch({ type: 'setHalfSeconds', halfSeconds: minutes * 60 });
  }

  function selectPreset(minutes: number) {
    setDraft(String(minutes));
    dispatch({ type: 'setHalfSeconds', halfSeconds: minutes * 60 });
  }

  return (
    <section className="card p-5">
      <h3 className="text-base font-semibold mb-1">試合時間の設定</h3>
      <p className="text-sm text-muted mb-4">
        何分ハーフで行いますか？（前半・後半にそれぞれ適用されます）
      </p>

      <div className="flex items-end gap-2 flex-wrap">
        <div className="w-32">
          <label className="block text-xs text-muted mb-1">1ハーフの長さ</label>
          <div className="flex items-center gap-2">
            <input
              className="input text-center font-mono text-lg"
              type="number"
              inputMode="numeric"
              min={MIN_HALF_MINUTES}
              max={MAX_HALF_MINUTES}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={(e) => commit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit((e.target as HTMLInputElement).value);
                }
              }}
            />
            <span className="text-sm text-muted">分</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted mr-1">クイック選択:</span>
        {PRESETS.map((m) => {
          const active = currentMinutes === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => selectPreset(m)}
              className={[
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition',
                active
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-white text-muted hover:bg-canvas hover:text-ink',
              ].join(' ')}
            >
              {m}分
            </button>
          );
        })}
      </div>

      <p className="text-xs text-muted mt-4">
        現在の設定: <span className="font-medium text-ink">前後半 {currentMinutes}分ハーフ</span>
        （試合合計 {currentMinutes * 2}分）
      </p>
    </section>
  );
}
