import { lossHighlightRange } from "@/lib/incident-loss";

type Tag = "h1" | "h2" | "span";

interface Props {
  title: string;
  lostAmount?: string | null;
  as?: Tag;
  className?: string;
}

/**
 * 인시던트 제목에서 피해액(+ 서버가 붙인 한화 괄호)만 연한 빨간색으로 강조합니다.
 */
export default function IncidentTitle({
  title,
  lostAmount,
  as = "span",
  className = "",
}: Props) {
  const range = lossHighlightRange(title, lostAmount ?? "");
  const Tag = as;

  if (!range) {
    return <Tag className={className}>{title}</Tag>;
  }

  const { start, end } = range;
  return (
    <Tag className={className}>
      {title.slice(0, start)}
      <span className="text-red-400/90 dark:text-red-400/75 font-[inherit]">
        {title.slice(start, end)}
      </span>
      {title.slice(end)}
    </Tag>
  );
}
