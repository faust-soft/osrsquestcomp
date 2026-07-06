import { getQuestScore } from "../lib/scoring";

type Props = {
  quests: any[];
  completedIds: number[];
  sortMode: string;
  questFilter: string;
  competitionEnded: boolean;
  setSortMode: (value: any) => void;
  setQuestFilter: (value: any) => void;
  onToggleQuest: (id: number) => void;
};

export function QuestList({
  quests,
  completedIds,
  sortMode,
  questFilter,
  competitionEnded,
  setSortMode,
  setQuestFilter,
  onToggleQuest,
}: Props) {
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-4 items-center">
        <label className="text-zinc-400">
          Sort by{" "}
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value)}
            className="rounded bg-zinc-900 border border-zinc-700 p-2 text-zinc-100"
          >
            <option value="alphabetical">
              Alphabetical
            </option>

            <option value="score-high">
              Most points gained
            </option>

            <option value="score-low">
              Least points gained
            </option>
          </select>
        </label>

        <label className="text-zinc-400">
          Show{" "}
          <select
            value={questFilter}
            onChange={(e) => setQuestFilter(e.target.value)}
            className="rounded bg-zinc-900 border border-zinc-700 p-2 text-zinc-100"
          >
            <option value="all">All quests</option>

            <option value="completed">
              Completed only
            </option>

            <option value="incomplete">
              Incomplete only
            </option>
          </select>
        </label>
      </div>

      <div className="grid gap-3">
        {quests.map((quest) => {
          const checked = completedIds.includes(
            quest.id
          );

          const score = getQuestScore(quest);

          return (
            <label
              key={quest.id}
              className={`rounded-lg border p-4 ${
                competitionEnded
                  ? "cursor-not-allowed opacity-70"
                  : "cursor-pointer"
              } ${
                checked
                  ? "border-emerald-500 bg-emerald-950/40"
                  : "border-zinc-800 bg-zinc-900"
              }`}
            >
              <div className="flex gap-3 items-start">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={competitionEnded}
                  onChange={() =>
                    onToggleQuest(quest.id)
                  }
                  className="mt-1"
                />

                <div className="flex-1">
                  <div className="font-bold">
                    {quest.name}
                  </div>

                  <div className="text-sm text-zinc-400">
                    {quest.questPoints} QP ·{" "}
                    {quest.difficulty} ·{" "}
                    {quest.length} ·{" "}
                    {quest.members
                      ? "Members"
                      : "F2P"}
                  </div>
                </div>

                <div className="text-right font-bold">
                  +{score.toFixed(1)}
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </>
  );
}