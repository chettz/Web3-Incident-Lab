/**
 * 카테고리명을 받아 항상 동일한 파스텔 계열 색상을 반환합니다.
 * (같은 이름 → 같은 색상, 결정론적 해시 기반)
 */

const PASTEL_PALETTE: { bg: string; text: string; border: string }[] = [
  { bg: "#fce7f3", text: "#9d174d", border: "#fbcfe8" }, // 핑크
  { bg: "#e0e7ff", text: "#3730a3", border: "#c7d2fe" }, // 인디고
  { bg: "#d1fae5", text: "#065f46", border: "#a7f3d0" }, // 에메랄드
  { bg: "#fef3c7", text: "#92400e", border: "#fde68a" }, // 앰버
  { bg: "#ede9fe", text: "#5b21b6", border: "#ddd6fe" }, // 바이올렛
  { bg: "#fee2e2", text: "#991b1b", border: "#fecaca" }, // 레드
  { bg: "#cffafe", text: "#155e75", border: "#a5f3fc" }, // 시안
  { bg: "#dcfce7", text: "#166534", border: "#bbf7d0" }, // 그린
  { bg: "#ffedd5", text: "#9a3412", border: "#fed7aa" }, // 오렌지
  { bg: "#f0fdf4", text: "#14532d", border: "#bbf7d0" }, // 라임
  { bg: "#fdf2f8", text: "#86198f", border: "#f5d0fe" }, // 퍼플
  { bg: "#f0f9ff", text: "#0c4a6e", border: "#bae6fd" }, // 스카이
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getCategoryColor(category: string) {
  if (!category) return PASTEL_PALETTE[0];
  const index = hashString(category) % PASTEL_PALETTE.length;
  return PASTEL_PALETTE[index];
}
