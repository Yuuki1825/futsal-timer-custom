import { useState } from 'react';
import { useMatch } from '../state/MatchContext';
import { buildMatchCSV, defaultFilename, downloadCSV } from '../lib/csvExport';
import { secondsToMMSS } from '../lib/format';
import { deriveStints, totalSecondsByPlayer } from '../lib/derive';
import type { ArchivedMatch, MatchData } from '../types';
import { GanttChart } from './GanttChart';
import { PlayTimeTable } from './PlayTimeTable';

function formatStartedAt(ts: number): string {
  const d = new Date(ts);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hh}:${mi}`;
}

function archivedAsMatchData(a: ArchivedMatch): MatchData {
  return {
    players: a.players,
    events: a.events,
    currentHalf: null,
    currentRemainingSeconds: null,
    halfSeconds: a.halfSeconds,
  };
}

function summaryStats(a: ArchivedMatch): { subs: number; totalSeconds: number } {
  const subs = a.events.filter((ev) => ev.type === 'sub').length;
  const stints = deriveStints(a.events, a.halfSeconds);
  const totals = totalSecondsByPlayer(stints, null, null);
  let total = 0;
  for (const v of totals.values()) total += v;
  return { subs, totalSeconds: total };
}

export function ArchiveModal({ onClose }: { onClose: () => void }) {
  const { match, dispatch } = useMatch();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const detail = match.archive.find((a) => a.id === detailId);

  // Newest first
  const sorted = [...match.archive].sort((a, b) => b.startedAt - a.startedAt);

  function handleExport(a: ArchivedMatch) {
    const csv = buildMatchCSV(archivedAsMatchData(a), a.label);
    downloadCSV(defaultFilename(a.label, a.startedAt), csv);
  }

  function handleDelete(a: ArchivedMatch) {
    if (!confirm(`「${a.label}」を削除しますか？\nこの操作は取り消せません。`)) return;
    dispatch({ type: 'deleteArchive', id: a.id });
  }

  function startRename(a: ArchivedMatch) {
    setRenamingId(a.id);
    setRenameValue(a.label);
  }
  function commitRename() {
    if (!renamingId) return;
    dispatch({ type: 'renameArchive', id: renamingId, label: renameValue });
    setRenamingId(null);
  }
  function cancelRename() {
    setRenamingId(null);
  }

  if (detail) {
    return (
      <ArchiveDetail archived={detail} onBack={() => setDetailId(null)} onClose={onClose} />
    );
  }

  return (
    <div className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4">
      <div className="card w-full max-w-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <header className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h3 className="text-base font-semibold">過去の試合</h3>
          <button className="text-muted hover:text-ink text-sm" onClick={onClose}>
            閉じる
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 bg-canvas">
          {sorted.length === 0 ? (
            <p className="text-sm text-muted text-center py-12">
              まだ保存された試合はありません。
              <br />
              「新しい試合を始める」を選んだ時、現在の試合データがここに保存されます。
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {sorted.map((a) => {
                const { subs, totalSeconds } = summaryStats(a);
                const isRenaming = renamingId === a.id;
                return (
                  <li key={a.id} className="card p-4">
                    <div className="flex items-start gap-3 flex-wrap">
                      <div className="flex-1 min-w-[180px]">
                        {isRenaming ? (
                          <div className="flex gap-2 items-center">
                            <input
                              className="input flex-1"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename();
                                if (e.key === 'Escape') cancelRename();
                              }}
                            />
                            <button className="btn-primary !py-2 !px-3 text-xs" onClick={commitRename}>
                              保存
                            </button>
                            <button className="btn-ghost !py-2 !px-3 text-xs" onClick={cancelRename}>
                              取消
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="font-medium text-base flex items-center gap-2 flex-wrap">
                              {a.label}
                              <button
                                className="text-xs text-muted underline-offset-2 hover:underline hover:text-ink"
                                onClick={() => startRename(a)}
                              >
                                名前を変更
                              </button>
                            </div>
                            <div className="text-xs text-muted mt-1">
                              {formatStartedAt(a.startedAt)} 開始 ・ 選手 {a.players.length} 名 ・ 交代 {subs} 回 ・ 出場累計 {secondsToMMSS(totalSeconds)}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    {!isRenaming && (
                      <div className="flex gap-2 mt-3 flex-wrap">
                        <button
                          className="btn-ghost !py-2 !px-3 text-xs"
                          onClick={() => setDetailId(a.id)}
                        >
                          詳細を見る
                        </button>
                        <button
                          className="btn-ghost !py-2 !px-3 text-xs"
                          onClick={() => handleExport(a)}
                        >
                          CSVで保存
                        </button>
                        <button
                          className="btn-danger !py-2 !px-3 text-xs ml-auto"
                          onClick={() => handleDelete(a)}
                        >
                          削除
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function ArchiveDetail({
  archived,
  onBack,
  onClose,
}: {
  archived: ArchivedMatch;
  onBack: () => void;
  onClose: () => void;
}) {
  const matchData = archivedAsMatchData(archived);
  return (
    <div className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4">
      <div className="card w-full max-w-3xl flex flex-col max-h-[92vh] overflow-hidden">
        <header className="flex items-center justify-between px-5 py-4 border-b border-line gap-3">
          <button
            className="text-muted hover:text-ink text-sm flex-shrink-0"
            onClick={onBack}
            title="一覧に戻る"
          >
            ← 一覧
          </button>
          <div className="flex-1 min-w-0 text-center">
            <div className="text-base font-semibold truncate">{archived.label}</div>
            <div className="text-xs text-muted">{formatStartedAt(archived.startedAt)} 開始</div>
          </div>
          <button className="text-muted hover:text-ink text-sm flex-shrink-0" onClick={onClose}>
            閉じる
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 bg-canvas flex flex-col gap-4">
          <section className="card p-5">
            <h4 className="text-sm font-semibold mb-3">出場タイムライン</h4>
            <GanttChart match={matchData} />
          </section>
          <section className="card p-5">
            <h4 className="text-sm font-semibold mb-3">出場時間サマリー</h4>
            <PlayTimeTable match={matchData} />
          </section>
          <button
            className="btn-ghost self-center !py-2 !px-4 text-sm"
            onClick={() => {
              const csv = buildMatchCSV(matchData, archived.label);
              downloadCSV(defaultFilename(archived.label, archived.startedAt), csv);
            }}
          >
            この試合をCSVで保存
          </button>
        </div>
      </div>
    </div>
  );
}
