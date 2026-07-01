import { useState } from 'react';
import { useMatch } from '../state/MatchContext';
import type { Half } from '../types';

export function LineupPicker({
  half,
  title,
  description,
  onConfirm,
  onCancel,
}: {
  half: Half;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel?: () => void;
}) {
  const { match, dispatch } = useMatch();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const players = [...match.players].sort((a, b) => a.number - b.number);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 5) next.add(id);
      return next;
    });
  }

  function handleConfirm() {
    if (selected.size !== 5) return;
    dispatch({ type: 'startHalf', half, starters: Array.from(selected) });
    onConfirm();
  }

  return (
    <div className="flex flex-col gap-4 p-4 max-w-3xl mx-auto w-full">
      <div className="card p-5">
        <h2 className="text-base font-semibold mb-1">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
        <div className="mt-3 flex items-center gap-2">
          <span className="chip">
            <span className={selected.size === 5 ? 'text-accent' : ''}>
              {selected.size}
            </span>
            <span>/ 5 人選択中</span>
          </span>
        </div>
      </div>

      <div className="card p-2">
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1">
          {players.map((p) => {
            const isSelected = selected.has(p.id);
            const isGK = p.role === 'GK';
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  className={[
                    'w-full text-left px-4 py-3 rounded-xl border transition flex items-center gap-3',
                    isSelected
                      ? 'border-accent bg-accent-soft'
                      : isGK
                        ? 'border-yellow-300 bg-yellow-50 hover:bg-yellow-100'
                        : 'border-line bg-white hover:bg-canvas',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'w-9 h-9 rounded-full flex items-center justify-center text-sm font-mono',
                      isSelected
                        ? 'bg-accent text-white'
                        : isGK
                          ? 'bg-yellow-200 text-yellow-900'
                          : 'bg-canvas text-muted',
                    ].join(' ')}
                  >
                    {p.number}
                  </span>
                  <span className="flex-1 flex items-center gap-2">
                    {p.name}
                    {isGK && (
                      <span className="chip !bg-yellow-100 !text-yellow-800 !border-yellow-300">
                        GK
                      </span>
                    )}
                  </span>
                  {isSelected && (
                    <span className="text-accent text-sm font-medium">選択中</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex gap-2">
        {onCancel && (
          <button className="btn-ghost flex-1" onClick={onCancel}>
            キャンセル
          </button>
        )}
        <button
          className="btn-primary flex-1 text-base py-4"
          disabled={selected.size !== 5}
          onClick={handleConfirm}
        >
          {half === 1 ? '前半キックオフ' : '後半キックオフ'}
        </button>
      </div>
    </div>
  );
}
