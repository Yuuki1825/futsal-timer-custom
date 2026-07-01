import { PlayerManager } from './PlayerManager';

export function RosterModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4">
      <div className="card w-full max-w-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <header className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h3 className="text-base font-semibold">選手の管理</h3>
          <button className="text-muted hover:text-ink text-sm" onClick={onClose}>
            閉じる
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 bg-canvas">
          <PlayerManager />
          <p className="text-xs text-muted mt-3 px-1">
            すでに試合に出場している選手は削除できません（記録の整合性を保つため）。
          </p>
        </div>
      </div>
    </div>
  );
}
