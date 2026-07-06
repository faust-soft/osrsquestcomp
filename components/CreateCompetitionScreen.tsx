type CreateCompetitionScreenProps = {
  createName: string;
  createStart: string;
  createEnd: string;
  setCreateName: (value: string) => void;
  setCreateStart: (value: string) => void;
  setCreateEnd: (value: string) => void;
  onCreate: () => void;
  onBack: () => void;
};

export function CreateCompetitionScreen({
  createName,
  createStart,
  createEnd,
  setCreateName,
  setCreateStart,
  setCreateEnd,
  onCreate,
  onBack,
}: CreateCompetitionScreenProps) {
  return (
    <section className="max-w-xl rounded-lg border border-zinc-800 bg-zinc-900 p-6">
      <h2 className="text-2xl font-bold mb-4">Create Competition</h2>

      <div className="grid gap-4">
        <input
          placeholder="Competition name"
          value={createName}
          onChange={(e) => setCreateName(e.target.value)}
          className="rounded bg-zinc-950 border border-zinc-700 p-3"
        />

        <label>
          <div className="text-sm text-zinc-400 mb-1">Start</div>
          <input
            type="datetime-local"
            value={createStart}
            onChange={(e) => setCreateStart(e.target.value)}
            className="w-full rounded bg-zinc-950 border border-zinc-700 p-3"
          />
        </label>

        <label>
          <div className="text-sm text-zinc-400 mb-1">Finish</div>
          <input
            type="datetime-local"
            value={createEnd}
            onChange={(e) => setCreateEnd(e.target.value)}
            className="w-full rounded bg-zinc-950 border border-zinc-700 p-3"
          />
        </label>

        <button
          onClick={onCreate}
          className="rounded bg-emerald-600 p-3 font-bold hover:bg-emerald-500"
        >
          Create
        </button>

        <button onClick={onBack} className="text-zinc-400">
          Back
        </button>
      </div>
    </section>
  );
}