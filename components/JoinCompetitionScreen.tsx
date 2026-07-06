type JoinCompetitionScreenProps = {
  joinCode: string;
  joinName: string;
  setJoinCode: (value: string) => void;
  setJoinName: (value: string) => void;
  onJoin: () => void;
  onBack: () => void;
};

export function JoinCompetitionScreen({
  joinCode,
  joinName,
  setJoinCode,
  setJoinName,
  onJoin,
  onBack,
}: JoinCompetitionScreenProps) {
  return (
    <section className="max-w-xl rounded-lg border border-zinc-800 bg-zinc-900 p-6">
      <h2 className="text-2xl font-bold mb-4">Join Competition</h2>

      <div className="grid gap-4">
        <input
          placeholder="Competition code"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          className="rounded bg-zinc-950 border border-zinc-700 p-3"
        />

        <input
          placeholder="Your display name"
          value={joinName}
          onChange={(e) => setJoinName(e.target.value)}
          className="rounded bg-zinc-950 border border-zinc-700 p-3"
        />

        <button
          onClick={onJoin}
          className="rounded bg-emerald-600 p-3 font-bold hover:bg-emerald-500"
        >
          Join
        </button>

        <button onClick={onBack} className="text-zinc-400">
          Back
        </button>
      </div>
    </section>
  );
}