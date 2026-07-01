import { useMatch } from '../state/MatchContext';
import { MatchSettings } from './MatchSettings';
import { PlayerManager } from './PlayerManager';

export function RosterScreen({ onContinue }: { onContinue: () => void }) {
  const { match } = useMatch();

  return (
    <div className="flex flex-col gap-6 p-4 max-w-3xl mx-auto w-full">
      <MatchSettings />
      <PlayerManager showHelp />
      <button
        className="btn-primary w-full text-base py-4"
        disabled={match.players.length < 5}
        onClick={onContinue}
      >
        試合開始へ進む
      </button>
    </div>
  );
}
