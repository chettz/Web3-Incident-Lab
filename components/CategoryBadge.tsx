import { getCategoryColor } from "@/lib/categoryColor";

export default function CategoryBadge({ name }: { name: string }) {
  const { bg, text, border } = getCategoryColor(name);
  return (
    <span
      className="text-sm font-medium px-2 py-0.5 rounded-sm"
      style={{ backgroundColor: bg, color: text, border: `1px solid ${border}` }}
    >
      {name}
    </span>
  );
}
