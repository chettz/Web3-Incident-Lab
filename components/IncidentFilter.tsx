"use client";

import type { Incident } from "@/lib/types";
import { getCategoryColor } from "@/lib/categoryColor";

interface Props {
  selected: string;
  onChange: (value: string) => void;
  total: number;
  categories: string[];
  incidents: Incident[];
  /** 타임라인 모드: `attack_vector` 집계만 사용할 때 */
  categoryCounts?: Record<string, number>;
}

export default function IncidentFilter({
  selected,
  onChange,
  total,
  categories,
  incidents,
  categoryCounts,
}: Props) {
  function countFor(cat: string) {
    if (categoryCounts != null) return categoryCounts[cat] ?? 0;
    return incidents.filter((i) => i.attack_vector === cat).length;
  }

  return (
    <section className="mb-8" aria-labelledby="incident-filter-label">
      <div className="flex flex-wrap items-center gap-2">
        <span
          id="incident-filter-label"
          className="text-xs text-base-content/45 uppercase tracking-wider mr-2"
        >
          필터
        </span>

        <button
          onClick={() => onChange("all")}
          className={`text-xs px-3 py-1 border transition-colors duration-100 ${
            selected === "all"
              ? "border-primary bg-primary text-primary-content"
              : "border-base-300 text-base-content/70 hover:border-primary hover:text-base-content"
          }`}
        >
          전체 <span className="ml-1 opacity-60">{total}</span>
        </button>

        {categories.map((cat) => {
          const count = countFor(cat);
          const isSelected = selected === cat;
          const { bg, text, border } = getCategoryColor(cat);

          const buttonStyle = isSelected
            ? { backgroundColor: bg, color: text, borderColor: border }
            : { backgroundColor: "transparent", color: text, borderColor: border };

          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChange(cat)}
              style={buttonStyle}
              className="text-xs px-3 py-1 border transition-colors duration-100"
            >
              {cat}
              {count > 0 && <span className="ml-1 opacity-50">{count}</span>}
              {count === 0 && <span className="ml-1 opacity-30">0</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
