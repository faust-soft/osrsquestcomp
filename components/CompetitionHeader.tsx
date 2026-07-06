type Props = {
  competition: any;
  player: any;
  countdown: string;
  competitionEnded: boolean;
  onLeave: () => void;
};

export function CompetitionHeader({
  competition,
  player,
  countdown,
  competitionEnded,
  onLeave,
}: Props) {
  return (
    <div className="mb-6 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
      <div className="font-bold">{competition.name}</div>

      <div className="text-sm text-zinc-400">
        Code: {competition.code} · Player: {player.display_name}
      </div>

      <div className="text-sm text-emerald-400 mt-1">
        {countdown}
      </div>

      {competitionEnded && (
        <div className="mt-2 rounded border border-red-700 bg-red-900/40 p-2 text-sm text-red-300">
          Competition finished. Final standings are locked.
        </div>
      )}

      <button
        onClick={onLeave}
        className="mt-3 text-sm text-zinc-400 hover:text-zinc-200"
      >
        Leave / switch player
      </button>
    </div>
  );
}