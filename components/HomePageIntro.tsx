/**
 * 메인(/) 히어로 — 타임라인/클래식 공통 카피 (문구·타이포 클래스 동일 유지)
 */
export default function HomePageIntro({ totalCount }: { totalCount?: number }) {
  return (
    <header className="mb-10">
      <span className="page-eyebrow">Incident Database</span>
      <h1 className="text-2xl font-bold text-base-content mb-2">
        Web3 Security Incidents
      </h1>
      {totalCount !== undefined ? (
        <p className="text-sm text-base-content/65 max-w-xl">
          Web3 해킹 사고를 AI가 한국어로 번역 및 요약합니다. 총{" "}
          <strong className="text-base-content">{totalCount}건</strong>의 해킹사고가
          수록되어 있습니다.
        </p>
      ) : (
        <p className="text-sm text-base-content/65 max-w-xl">
          Web3 해킹 사고를 AI가 한국어로 번역 및 요약합니다.
        </p>
      )}
    </header>
  );
}
