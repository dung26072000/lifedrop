import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { STEPS, stepHref, type StepKey } from "./data";

/**
 * Thanh tiến trình các bước. Bước đã làm (≤ currentStep) và bước kế tiếp bấm được để chuyển nhanh.
 * Khi chưa có lượt hiến (donationId = null) chỉ bước 1 bấm được.
 */
export function Stepper({
  active,
  donationId,
  currentStep,
}: {
  active: StepKey;
  donationId: string | null;
  currentStep: number;
}) {
  const activeN = STEPS.find((s) => s.key === active)!.n;
  return (
    <ol className="mb-6 grid grid-cols-6 gap-1 rounded-xl border bg-card p-2 shadow-sm">
      {STEPS.map((s) => {
        const done = donationId ? s.n <= currentStep && s.n !== activeN : s.n < activeN;
        const isActive = s.n === activeN;
        const reachable =
          !isActive && (s.key === "donor" ? !donationId : !!donationId && s.n <= Math.max(currentStep + 1, 2));
        const body = (
          <>
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                isActive && "bg-primary text-primary-foreground",
                done && !isActive && "bg-success/15 text-success",
                !isActive && !done && "bg-muted text-muted-foreground",
              )}
            >
              {done && !isActive ? <Check className="size-4" /> : s.n}
            </span>
            <span className={cn("hidden text-sm sm:inline", isActive ? "font-semibold" : "text-muted-foreground")}>
              {s.label}
            </span>
          </>
        );
        return (
          <li key={s.key}>
            {reachable ? (
              <Link
                href={stepHref(donationId ?? "", s.key)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted"
              >
                {body}
              </Link>
            ) : (
              <div
                aria-current={isActive ? "step" : undefined}
                className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5", isActive && "bg-primary/8")}
              >
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
