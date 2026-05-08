export default function HomeLoading() {
  return (
    <div className="animate-pulse space-y-8" aria-busy>
      <div className="space-y-2">
        <div className="h-3 w-32 rounded bg-base-200" />
        <div className="h-8 w-64 max-w-full rounded bg-base-200" />
        <div className="h-4 w-full max-w-xl rounded bg-base-200" />
      </div>
      <div className="border-t border-base-200 pt-8">
        <div className="mb-6 flex flex-wrap gap-2">
          <div className="h-7 w-24 rounded border border-base-200 bg-base-200/50" />
          <div className="h-7 w-20 rounded border border-base-200 bg-base-200/50" />
          <div className="h-7 w-28 rounded border border-base-200 bg-base-200/50" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-32 rounded border border-base-200 bg-base-200/40" />
          ))}
        </div>
      </div>
    </div>
  );
}
