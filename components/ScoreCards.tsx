type Props = {
  stats: any;
  questDatabaseCount: number;
};

export function ScoreCards({
  stats,
  questDatabaseCount,
}: Props) {
  return (
    <section className="grid gap-4 mb-8 md:grid-cols-5">
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="text-zinc-400 text-sm">Score</div>
        <div className="text-3xl font-bold">
          {stats.score.toFixed(1)}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="text-zinc-400 text-sm">
          Quest Count Bonus
        </div>
        <div className="text-3xl font-bold">
          +{stats.completionBonus}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="text-zinc-400 text-sm">
          Quest Points
        </div>
        <div className="text-3xl font-bold">
          {stats.totalQuestPoints}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="text-zinc-400 text-sm">
          RFD Progress
        </div>
        <div className="text-3xl font-bold">
          {stats.rfdCompletedCount}/10
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
        <div className="text-zinc-400 text-sm">
          Quest Database
        </div>
        <div className="text-3xl font-bold">
          {questDatabaseCount}
        </div>
      </div>
    </section>
  );
}