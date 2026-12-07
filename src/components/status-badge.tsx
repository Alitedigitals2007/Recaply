import { getCategory } from "@/lib/domain";
import { Badge } from "@/components/ui";

export function CategoryBadge({ category }: { category: string }) {
  const meta = getCategory(category);
  if (!meta) return <Badge>{category}</Badge>;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em]"
      style={{
        borderColor: `${meta.accent}40`,
        backgroundColor: `${meta.accent}14`,
        color: meta.accentSoft,
      }}
    >
      {meta.shortLabel}
    </span>
  );
}

const statusStyles: Record<
  string,
  { label: string; className: string }
> = {
  draft: { label: "Draft", className: "border-white/10 bg-white/[0.05] text-muted" },
  uploading: {
    label: "Uploading",
    className: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200",
  },
  parsing: {
    label: "Parsing",
    className: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  },
  interpreting: {
    label: "Interpreting",
    className: "border-violet-400/30 bg-violet-400/10 text-violet-200",
  },
  rendering: {
    label: "Rendering",
    className: "border-violet-400/30 bg-violet-400/10 text-violet-200",
  },
  completed: {
    label: "Complete",
    className: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  },
  failed: {
    label: "Failed",
    className: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const style = statusStyles[status] ?? statusStyles.draft;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] ${style.className}`}
    >
      {style.label}
    </span>
  );
}
