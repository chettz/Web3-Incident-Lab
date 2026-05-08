import Link from "next/link";
import type { Incident } from "@/lib/types";
import { getCategoryColor } from "@/lib/categoryColor";

interface Props {
  incident: Incident;
  /** 타임라인 전용: 겉 패널이 테두리·배경을 담당할 때 내부는 링크+콘텐츠만 */
  embedInTimeline?: boolean;
}

function CategoryBadge({ name }: { name: string }) {
  const { bg, text, border } = getCategoryColor(name);
  return (
    <span
      className="text-xs font-medium px-2 py-0.5 rounded-sm"
      style={{ backgroundColor: bg, color: text, border: `1px solid ${border}` }}
    >
      {name}
    </span>
  );
}

export default function IncidentCard({ incident, embedInTimeline }: Props) {
  return (
    <Link
      prefetch
      href={`/incidents/${incident.id}`}
      className="block group rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-base-100"
    >
      <article
        className={
          embedInTimeline
            ? "flex flex-col gap-3"
            : "card-minimal flex flex-col gap-3"
        }
      >
        <h2 className="text-sm font-semibold text-base-content leading-snug group-hover:text-accent transition-colors">
          {incident.title}
        </h2>

        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {incident.attack_vector ? (
              <CategoryBadge name={incident.attack_vector} />
            ) : (
              <span className="text-xs text-base-content/35 italic">미분류</span>
            )}
            {incident.lost_amount && incident.lost_amount !== "미확인" && (
              <span className="amount-danger text-xs">{incident.lost_amount}</span>
            )}
          </div>
          {incident.attack_description && (
            <p className="text-xs text-base-content/45 leading-relaxed">
              {incident.attack_description}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}
