import { useRef, useState } from 'react';
import { useMatch } from '../state/MatchContext';
import type { GameEvent, Player, PlayerRole } from '../types';

function isReferenced(events: GameEvent[], id: string): boolean {
  return events.some((ev) => {
    if (ev.type === 'startHalf') return ev.starters.includes(id);
    if (ev.type === 'sub') return ev.outIds.includes(id) || ev.inIds.includes(id);
    return false;
  });
}

export function PlayerManager({
  showHelp,
}: {
  showHelp?: boolean;
}) {
  const { match, dispatch } = useMatch();
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [role, setRole] = useState<PlayerRole>('FP');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNumber, setEditNumber] = useState('');
  const [editRole, setEditRole] = useState<PlayerRole>('FP');
  const numberInputRef = useRef<HTMLInputElement>(null);

  const sortedPlayers = [...match.players].sort((a, b) => a.number - b.number);

  function handleAdd() {
    const trimmed = name.trim();
    if (!trimmed || number === '') return;
    const num = Number(number);
    if (!Number.isFinite(num)) return;
    if (match.players.some((p) => p.number === num)) {
      alert(`背番号 ${num} はすでに使われています`);
      return;
    }
    dispatch({ type: 'addPlayer', name: trimmed, number: num, role });
    setName('');
    setNumber('');
  }

  function startEdit(p: Player) {
    setEditingId(p.id);
    setEditName(p.name);
    setEditNumber(String(p.number));
    setEditRole(p.role);
  }

  function saveEdit() {
    if (!editingId) return;
    const trimmed = editName.trim();
    const num = Number(editNumber);
    if (!trimmed || !Number.isFinite(num)) return;
    if (match.players.some((p) => p.id !== editingId && p.number === num)) {
      alert(`背番号 ${num} はすでに使われています`);
      return;
    }
    dispatch({ type: 'updatePlayer', id: editingId, name: trimmed, number: num, role: editRole });
    setEditingId(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  function handleRemove(p: Player) {
    if (isReferenced(match.events, p.id)) {
      alert('この選手はすでに試合に出場しているため削除できません。');
      return;
    }
    if (!confirm(`#${p.number} ${p.name} を削除しますか？`)) return;
    dispatch({ type: 'removePlayer', id: p.id });
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="card p-5">
        <h3 className="text-base font-semibold mb-3">選手を追加</h3>
        <div className="flex gap-2 flex-wrap items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs text-muted mb-1">名前</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="山田 太郎"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  numberInputRef.current?.focus();
                }
              }}
            />
          </div>
          <div className="w-28">
            <label className="block text-xs text-muted mb-1">背番号</label>
            <input
              ref={numberInputRef}
              className="input"
              type="number"
              inputMode="numeric"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="10"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && name.trim() !== '' && number !== '') {
                  handleAdd();
                }
              }}
            />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">ポジション</label>
            <RoleSelector value={role} onChange={setRole} />
          </div>
          <button
            className="btn-primary h-[46px]"
            onClick={handleAdd}
            disabled={!name.trim() || number === ''}
          >
            追加
          </button>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between mb-3 gap-2">
          <h3 className="text-base font-semibold">
            登録選手 ({match.players.length})
          </h3>
          {showHelp && (
            <span className="text-xs text-muted">
              試合開始には5人以上必要です
            </span>
          )}
        </div>
        {sortedPlayers.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">
            まだ選手が登録されていません
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {sortedPlayers.map((p) => {
              const locked = isReferenced(match.events, p.id);
              const isGK = p.role === 'GK';
              const isEditing = editingId === p.id;
              return (
                <li
                  key={p.id}
                  className={[
                    'flex items-center gap-2 flex-wrap px-3 py-2.5 rounded-xl border',
                    isGK
                      ? 'border-yellow-300 bg-yellow-50'
                      : 'border-line bg-white',
                  ].join(' ')}
                >
                  {isEditing ? (
                    <>
                      <input
                        className="input w-20"
                        type="number"
                        inputMode="numeric"
                        value={editNumber}
                        onChange={(e) => setEditNumber(e.target.value)}
                      />
                      <input
                        className="input flex-1 min-w-[120px]"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                      <RoleSelector value={editRole} onChange={setEditRole} />
                      <button className="btn-primary !py-2 !px-3" onClick={saveEdit}>
                        保存
                      </button>
                      <button className="btn-ghost !py-2 !px-3" onClick={cancelEdit}>
                        取消
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="w-10 text-center font-mono text-sm text-muted">
                        #{p.number}
                      </span>
                      <span className="flex-1 min-w-[80px] text-base flex items-center gap-2">
                        {p.name}
                        {isGK && (
                          <span className="chip !bg-yellow-100 !text-yellow-800 !border-yellow-300">
                            GK
                          </span>
                        )}
                      </span>
                      <button
                        className="btn-ghost !py-1.5 !px-3 text-xs"
                        onClick={() => startEdit(p)}
                      >
                        編集
                      </button>
                      <button
                        className="btn-danger !py-1.5 !px-3 text-xs disabled:opacity-30"
                        onClick={() => handleRemove(p)}
                        disabled={locked}
                        title={locked ? 'すでに試合に出場している選手は削除できません' : undefined}
                      >
                        削除
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function RoleSelector({
  value,
  onChange,
}: {
  value: PlayerRole;
  onChange: (v: PlayerRole) => void;
}) {
  return (
    <div className="inline-flex rounded-xl border border-line bg-white p-0.5">
      {(['FP', 'GK'] as PlayerRole[]).map((r) => {
        const active = value === r;
        return (
          <button
            key={r}
            type="button"
            onClick={() => onChange(r)}
            className={[
              'px-3 py-1.5 text-xs font-medium rounded-lg transition',
              active
                ? r === 'GK'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-accent text-white'
                : 'text-muted hover:text-ink',
            ].join(' ')}
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}
