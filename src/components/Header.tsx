import { useEffect, useRef, useState } from 'react';
import { useMatch } from '../state/MatchContext';
import { clearStorage } from '../lib/storage';
import { buildMatchCSV, defaultFilename, downloadCSV } from '../lib/csvExport';
import type { Phase } from '../types';
import { RosterModal } from './RosterModal';
import { ArchiveModal } from './ArchiveModal';

const phaseLabel: Record<Phase, string> = {
  roster: '選手登録',
  preFirstHalf: 'スタメン選択',
  firstHalf: '前半',
  halftime: 'ハーフタイム',
  preSecondHalf: '後半メンバー選択',
  secondHalf: '後半',
  finished: '試合終了',
};

export function Header({
  onResetToRoster,
}: {
  onResetToRoster: () => void;
}) {
  const { match, dispatch, phase } = useMatch();
  const [showRoster, setShowRoster] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState('');

  const canUndo = match.events.length > 0;
  const canEditRoster = phase !== 'roster';
  const canExport = match.events.length > 0;
  const showLabel = phase !== 'roster';
  const hasArchive = match.archive.length > 0;

  function handleUndo() {
    if (!canUndo) return;
    if (!confirm('直前のイベントを取り消しますか？')) return;
    dispatch({ type: 'undoLastEvent' });
  }

  function handleNewMatch() {
    const willArchive = match.events.length > 0;
    const message = willArchive
      ? '現在の試合を保存して、新しい試合を開始しますか？\n（過去の試合データはメニューの「過去の試合」から見られます）'
      : '新しい試合を開始しますか？';
    if (!confirm(message)) return;
    dispatch({ type: 'resetMatch' });
    onResetToRoster();
  }

  function handleClearAll() {
    if (!confirm('すべてのデータ（選手・試合・履歴）を削除します。よろしいですか？')) return;
    clearStorage();
    location.reload();
  }

  function handleExportCSV() {
    const csv = buildMatchCSV(match, match.label);
    downloadCSV(defaultFilename(match.label), csv);
  }

  function startEditLabel() {
    setLabelDraft(match.label);
    setEditingLabel(true);
  }
  function commitLabel() {
    dispatch({ type: 'setLabel', label: labelDraft });
    setEditingLabel(false);
  }
  function cancelLabel() {
    setEditingLabel(false);
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-canvas/85 backdrop-blur border-b border-line">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-base font-semibold leading-tight truncate">
              フットサル時間管理
            </div>
            <div className="text-xs text-muted mt-0.5 flex items-center gap-2 flex-wrap min-w-0">
              <span>{phaseLabel[phase]}</span>
              {showLabel && (
                editingLabel ? (
                  <span className="flex items-center gap-1">
                    <input
                      className="input !py-1 !px-2 !text-xs w-40"
                      value={labelDraft}
                      onChange={(e) => setLabelDraft(e.target.value)}
                      placeholder="例: vs ABC FC"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitLabel();
                        if (e.key === 'Escape') cancelLabel();
                      }}
                    />
                    <button className="text-accent text-xs font-medium" onClick={commitLabel}>
                      保存
                    </button>
                    <button className="text-muted text-xs" onClick={cancelLabel}>
                      取消
                    </button>
                  </span>
                ) : (
                  <button
                    className="truncate hover:text-ink underline-offset-2 hover:underline"
                    onClick={startEditLabel}
                    title="クリックしてラベルを編集"
                  >
                    {match.label || '＋ ラベルを付ける'}
                  </button>
                )
              )}
            </div>
          </div>
          {canUndo && (
            <button
              className="btn-ghost !py-2 !px-3 text-xs flex-shrink-0"
              onClick={handleUndo}
              title="直前のイベントを取り消し"
            >
              ↶ 取消
            </button>
          )}
          <Menu
            onEditRoster={canEditRoster ? () => setShowRoster(true) : null}
            onExportCSV={canExport ? handleExportCSV : null}
            onShowArchive={hasArchive ? () => setShowArchive(true) : null}
            onNewMatch={handleNewMatch}
            onClearAll={handleClearAll}
          />
        </div>
      </header>
      {showRoster && <RosterModal onClose={() => setShowRoster(false)} />}
      {showArchive && <ArchiveModal onClose={() => setShowArchive(false)} />}
    </>
  );
}

function Menu({
  onEditRoster,
  onExportCSV,
  onShowArchive,
  onNewMatch,
  onClearAll,
}: {
  onEditRoster: (() => void) | null;
  onExportCSV: (() => void) | null;
  onShowArchive: (() => void) | null;
  onNewMatch: () => void;
  onClearAll: () => void;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  function close() {
    detailsRef.current?.removeAttribute('open');
  }

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      const el = detailsRef.current;
      if (!el || !el.open) return;
      if (el.contains(e.target as Node)) return;
      close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && detailsRef.current?.open) close();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  function closeMenu(_e: React.MouseEvent) {
    close();
  }
  return (
    <details ref={detailsRef} className="relative">
      <summary className="list-none cursor-pointer btn-ghost !py-2 !px-3 text-xs select-none">
        メニュー
      </summary>
      <div className="absolute right-0 mt-1 w-56 card p-2 z-40">
        {onEditRoster && (
          <button
            className="w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-canvas"
            onClick={(e) => {
              closeMenu(e);
              onEditRoster();
            }}
          >
            選手を編集
          </button>
        )}
        {onExportCSV && (
          <button
            className="w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-canvas"
            onClick={(e) => {
              closeMenu(e);
              onExportCSV();
            }}
          >
            CSVで保存
          </button>
        )}
        {onShowArchive && (
          <button
            className="w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-canvas"
            onClick={(e) => {
              closeMenu(e);
              onShowArchive();
            }}
          >
            過去の試合
          </button>
        )}
        <button
          className="w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-canvas"
          onClick={onNewMatch}
        >
          新しい試合を始める
        </button>
        <button
          className="w-full text-left rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          onClick={onClearAll}
        >
          全データを削除
        </button>
      </div>
    </details>
  );
}
