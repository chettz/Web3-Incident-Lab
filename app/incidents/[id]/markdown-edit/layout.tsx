/**
 * 레이아웃 전환 시 전역 헤더/푸터 위에 편집 전용 화면을 깔습니다(팝업이 아닌 별도 경로 UX).
 */
export default function IncidentMarkdownEditLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[220] flex flex-col bg-base-100 text-base-content">
      {children}
    </div>
  );
}
