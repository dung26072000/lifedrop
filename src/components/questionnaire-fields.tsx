import type { Gender } from "@prisma/client";
import { AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui";
import { ANSWER_LABEL, type Answer, type QuestionnaireData, sectionsFor } from "@/lib/questionnaire";
import { cn } from "@/lib/utils";

/**
 * Các câu hỏi của phiếu đăng ký, mỗi câu hai ô Có / Không (radio `a_<mã>`) và ô ghi thêm (`d_<mã>`).
 * Câu trả lời cần chú ý được tô vàng ngay khi chọn (CSS :has, không cần JS).
 */
export function QuestionnaireFields({
  gender,
  values = {},
  errors = {},
}: {
  gender: Gender;
  values?: Record<string, string>;
  errors?: Record<string, string>;
}) {
  return (
    <div className="grid gap-5">
      {sectionsFor(gender).map((s) => (
        <fieldset key={s.n} className="grid gap-2">
          {s.title && (
            <legend className="mb-2 text-sm font-semibold">
              {s.n}. {s.title}
            </legend>
          )}
          {s.questions.map((q, i) => {
            const name = `a_${q.key}`;
            const err = errors[name];
            const label = s.title ? `${s.n}.${i + 1}` : `${s.n}.`;
            return (
              <div
                key={q.key}
                data-question={q.key}
                data-invalid={err ? "" : undefined}
                className={cn(
                  "group grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_auto] sm:items-start",
                  "has-[[data-alert]:checked]:border-warning has-[[data-alert]:checked]:bg-warning/10",
                  err && "border-destructive",
                )}
              >
                <div className="grid gap-2">
                  <p className="text-sm">
                    <span className="mr-1 font-medium text-muted-foreground tabular-nums">{label}</span>
                    {q.text}
                  </p>
                  <p className="hidden items-center gap-1 text-xs font-medium text-[oklch(0.45_0.11_70)] group-has-[[data-alert]:checked]:flex">
                    <AlertTriangle className="size-3.5 text-warning" /> Cần bác sĩ xem
                  </p>
                  {q.detail && (
                    <Input
                      name={`d_${q.detail.key}`}
                      defaultValue={values[`d_${q.detail.key}`] ?? ""}
                      placeholder={q.detail.label}
                      aria-label={q.detail.label}
                      maxLength={300}
                      className="h-9"
                    />
                  )}
                  {err && <p className="text-xs text-destructive">{err}</p>}
                </div>
                <div className="flex gap-2" role="radiogroup" aria-label={q.text}>
                  {(["YES", "NO"] as Answer[]).map((a) => (
                    <label
                      key={a}
                      className="flex h-9 min-w-20 cursor-pointer items-center justify-center gap-2 rounded-md border bg-background px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:font-medium"
                    >
                      <input
                        type="radio"
                        name={name}
                        value={a}
                        defaultChecked={values[name] === a}
                        data-alert={q.alertOn === a ? "" : undefined}
                        className="size-4 accent-[var(--primary)]"
                      />
                      {ANSWER_LABEL[a]}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </fieldset>
      ))}
    </div>
  );
}

/** Xem phiếu (chỉ đọc). */
export function QuestionnaireAnswers({ data, gender }: { data: QuestionnaireData; gender: Gender }) {
  return (
    <ol className="grid gap-1.5 text-sm">
      {sectionsFor(gender).map((s) =>
        s.questions.map((q, i) => {
          const a = data.answers[q.key];
          const flagged = a != null && q.alertOn === a;
          const detail = q.detail ? data.details[q.detail.key] : undefined;
          return (
            <li
              key={q.key}
              className={cn(
                "grid grid-cols-[2.5rem_1fr_auto] gap-2 rounded-md px-2 py-1.5",
                flagged && "bg-warning/10",
              )}
            >
              <span className="text-muted-foreground tabular-nums">{s.title ? `${s.n}.${i + 1}` : `${s.n}.`}</span>
              <span>
                {i === 0 && s.title && <span className="block text-xs text-muted-foreground">{s.title}</span>}
                {q.text}
                {detail && <span className="block text-xs text-muted-foreground">{q.detail!.label}: {detail}</span>}
              </span>
              <span
                className={cn(
                  "font-medium whitespace-nowrap",
                  flagged ? "text-[oklch(0.45_0.11_70)]" : a ? "" : "text-muted-foreground",
                )}
              >
                {flagged && <AlertTriangle className="mr-1 inline size-3.5 text-warning" />}
                {a ? ANSWER_LABEL[a] : "—"}
              </span>
            </li>
          );
        }),
      )}
    </ol>
  );
}
