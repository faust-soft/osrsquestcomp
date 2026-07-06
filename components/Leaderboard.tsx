type Props = {
  leaderboard: any[];
};

export function Leaderboard({
  leaderboard,
}: Props) {
  return (
    <section className="mb-8 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
      <h2 className="text-2xl font-bold mb-4">
        Leaderboard
      </h2>

      <div className="grid gap-2">
        {leaderboard.map((entry, index) => (
          <div
            key={entry.id}
            className="flex justify-between rounded bg-zinc-950 p-3"
          >
            <span>
              {index + 1}. {entry.display_name}
            </span>

            <span>
              {entry.stats.score.toFixed(1)} pts
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}