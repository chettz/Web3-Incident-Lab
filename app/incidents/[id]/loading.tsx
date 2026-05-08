/** 상세 RSC 로딩 중 즉시 표시 — 빈 화면 대기 완화 */
export default function IncidentLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse space-y-6" aria-busy>
      <div className="h-3 w-40 rounded bg-base-300" />
      <div className="h-8 w-4/5 max-w-xl rounded bg-base-300" />
      <div className="h-4 w-full rounded bg-base-200" />
      <div className="h-24 w-full rounded border border-base-300 bg-base-200/60" />
      <div className="space-y-2">
        <div className="h-3 w-full rounded bg-base-200" />
        <div className="h-3 w-full rounded bg-base-200" />
        <div className="h-3 w-4/5 rounded bg-base-200" />
      </div>
    </div>
  );
}
