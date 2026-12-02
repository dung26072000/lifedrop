import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Nhãn "Nhóm máu hiếm"; rê chuột thấy loại hiếm. */
export function RareBloodBadge({
  note,
  showNote = false,
  className,
}: {
  note?: string | null;
  showNote?: boolean;
  className?: string;
}) {
  return (
    <span
      title={note ? `Nhóm máu hiếm: ${note}` : "Nhóm máu hiếm"}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-primary",
        className,
      )}
    >
      <Star className="size-3 fill-current" aria-hidden />
      Nhóm máu hiếm{showNote && note ? `: ${note}` : ""}
    </span>
  );
}
