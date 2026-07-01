import { useState } from 'react';
import { useMatch } from '../state/MatchContext';
import { lastRemainingInHalf } from '../lib/derive';
import { secondsToMMSS } from '../lib/format';
import { TimeInput } from './TimeInput';
import type { Half, Player } from '../types';

export function SubActionBar({
  half,
  outIds,
  inIds,
  onClear,
  onConfirmed,
}: {
  half: Half;
  outIds: Set<string>;
  inIds: Set<string>;
  onClear: () => void;
  onConfirmed: () => void;
}) {
  const { match, dispatch } = useMatch();
  const [remaining, setRemaining] = useState<number | null>(
    match.currentRemainingSeconds
  );

  const playersById = new Map<string, Player>();
  match.players.forEach((p) => playersById.set(p.id, p));
  const lastRemaining = lastRemainingInHalf(match.events, half, match.halfSeconds);

  const countMatch = outIds.size === inIds.size && outIds.size > 0;
  const timeOk = remaining !== null && remaining <= lastRemaining;
  const canConfirm = countMatch && timeOk;

  let hint: string;
  if (outIds.size === 0 && inIds.size === 0) {
    hint = 'ピッチから OUT、ベンチから IN を同人数タップしてください';
  } else if (outIds.size > inIds.size) {
    hint = `あと IN を ${outIds.size - inIds.size} 人選んでください`;
  } else if (inIds.size > outIds.size) {
    hint = `あと OUT を ${inIds.size - outIds.size} 人選んでください`;
  } else if (remaining === null) {
    hint = '残り時間を入力してください';
  } else if (remaining > lastRemaining) {
    hint = `直前のイベント (${secondsToMMSS(lastRemaining)}) より大きい値です`;
  } else {
    hint = `${outIds.size} 人を交代します`;
  }

  function handleConfirm() {
    if (!canConfirm || remaining === null) return;
    dispatch({
      type: 'sub',
      half,
      remainingSeconds: remaining,
      outIds: Array.from(outIds),
      inIds: Array.from(inIds),
    });
    onConfirmed();
  }

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line shadow-[0_-2px_8px_rgba(20,22,26,0.06)]">
      <div className="max-w-4xl mx-auto px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-medium">
              OUT <span className="font-mono">{outIds.size}</span>
              <span className="text-muted mx-2">/</span>
              IN <span className="font-mono">{inIds.size}</span>
            </span>
            <span
              className={[
                'text-xs',
                canConfirm ? 'text-muted' : 'text-red-600',
              ].join(' ')}
            >
              {hint}
            </span>
          </div>
          <SelectionPreview
            outPlayers={subset(playersById, outIds)}
            inPlayers={subset(playersById, inIds)}
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex flex-col items-center">
            <span className="text-[11px] text-muted mb-1">残り時間</span>
            <div className="scale-90 origin-bottom">
              <TimeInput
                valueSeconds={remaining}
                onChange={setRemaining}
                maxSeconds={match.halfSeconds}
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 self-stretch">
            <button className="btn-ghost !py-2 !px-3 text-xs" onClick={onClear}>
              キャンセル
            </button>
            <button
              className="btn-primary !py-2 !px-3 text-sm"
              disabled={!canConfirm}
              onClick={handleConfirm}
            >
              交代する
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function subset(map: Map<string, Player>, ids: Set<string>): Player[] {
  return [...ids]
    .map((id) => map.get(id))
    .filter((p): p is Player => Boolean(p))
    .sort((a, b) => a.number - b.number);
}

function SelectionPreview({
  outPlayers,
  inPlayers,
}: {
  outPlayers: Player[];
  inPlayers: Player[];
}) {
  if (outPlayers.length === 0 && inPlayers.length === 0) return null;
  return (
    <div className="flex items-center gap-3 text-xs text-muted overflow-x-auto">
      {outPlayers.length > 0 && (
        <span className="whitespace-nowrap">
          <span className="text-red-600 font-medium mr-1">OUT</span>
          {outPlayers.map((p) => `#${p.number} ${p.name}`).join(', ')}
        </span>
      )}
      {inPlayers.length > 0 && (
        <span className="whitespace-nowrap">
          <span className="text-accent font-medium mr-1">IN</span>
          {inPlayers.map((p) => `#${p.number} ${p.name}`).join(', ')}
        </span>
      )}
    </div>
  );
}
