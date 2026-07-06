type HomeScreenProps = {
  onCreate: () => void;
  onJoin: () => void;
};

export function HomeScreen({ onCreate, onJoin }: HomeScreenProps) {
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <button
        onClick={onCreate}
        className="rounded-lg border border-zinc-800 bg-zinc-900 p-8 text-left hover:border-emerald-500"
      >
        <div className="text-2xl font-bold">Create Competition</div>
        <p className="text-zinc-400 mt-2">Start a new quest competition.</p>
      </button>

      <button
        onClick={onJoin}
        className="rounded-lg border border-zinc-800 bg-zinc-900 p-8 text-left hover:border-emerald-500"
      >
        <div className="text-2xl font-bold">Join Competition</div>
        <p className="text-zinc-400 mt-2">Enter a code and player name.</p>
      </button>
    </section>
  );
}