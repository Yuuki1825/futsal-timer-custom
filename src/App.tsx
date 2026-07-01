import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { RosterScreen } from './components/RosterScreen';
import { LineupPicker } from './components/LineupPicker';
import { MatchScreen } from './components/MatchScreen';
import { GanttChart } from './components/GanttChart';
import { PlayTimeTable } from './components/PlayTimeTable';
import { useMatch } from './state/MatchContext';

type Override = null | 'roster' | 'preFirstHalf' | 'preSecondHalf';

export function App() {
  const { phase } = useMatch();
  const [override, setOverride] = useState<Override>(null);

  useEffect(() => {
    if (override === 'preFirstHalf' && phase === 'firstHalf') setOverride(null);
    if (override === 'preSecondHalf' && phase === 'secondHalf') setOverride(null);
    if (override === 'roster' && phase === 'roster') setOverride(null);
  }, [phase, override]);

  const effective = override ?? phase;

  return (
    <div className="min-h-full pb-12">
      <Header onResetToRoster={() => setOverride('roster')} />

      {effective === 'roster' && (
        <RosterScreen onContinue={() => setOverride('preFirstHalf')} />
      )}

      {effective === 'preFirstHalf' && (
        <LineupPicker
          half={1}
          title="前半のスタメンを選択"
          description="ピッチに立つ5人をタップで選んでください"
          onConfirm={() => setOverride(null)}
          onCancel={() => setOverride('roster')}
        />
      )}

      {effective === 'firstHalf' && <MatchScreen half={1} />}

      {effective === 'halftime' && (
        <HalftimeScreen onContinue={() => setOverride('preSecondHalf')} />
      )}

      {effective === 'preSecondHalf' && (
        <LineupPicker
          half={2}
          title="後半のメンバーを選択"
          description="後半開始時にピッチに立つ5人を選んでください"
          onConfirm={() => setOverride(null)}
        />
      )}

      {effective === 'secondHalf' && <MatchScreen half={2} />}

      {effective === 'finished' && <FinishedScreen />}
    </div>
  );
}

function HalftimeScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="flex flex-col gap-4 p-4 max-w-3xl mx-auto w-full">
      <section className="card p-6 text-center">
        <h2 className="text-lg font-semibold mb-2">前半終了</h2>
        <p className="text-sm text-muted">
          ハーフタイムです。後半開始時にメンバーを再選択してください。
        </p>
      </section>
      <section className="card p-5">
        <h3 className="text-sm font-semibold mb-3">前半の出場時間</h3>
        <PlayTimeTable />
      </section>
      <section className="card p-5">
        <h3 className="text-sm font-semibold mb-3">タイムライン</h3>
        <GanttChart />
      </section>
      <button className="btn-primary w-full text-base py-4" onClick={onContinue}>
        後半メンバーを選択する
      </button>
    </div>
  );
}

function FinishedScreen() {
  return (
    <div className="flex flex-col gap-4 p-4 max-w-4xl mx-auto w-full">
      <section className="card p-6 text-center">
        <h2 className="text-lg font-semibold mb-2">試合終了</h2>
        <p className="text-sm text-muted">お疲れさまでした。</p>
      </section>
      <section className="card p-5">
        <h3 className="text-sm font-semibold mb-3">出場時間サマリー</h3>
        <PlayTimeTable />
      </section>
      <section className="card p-5">
        <h3 className="text-sm font-semibold mb-3">タイムライン</h3>
        <GanttChart />
      </section>
    </div>
  );
}
