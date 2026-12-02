"use client";

import { useActionState } from "react";
import { Alert, Card, CardContent, CardHeader, CardTitle, Field, Select, Textarea } from "@/components/ui";
import { formKey, type FormState } from "@/lib/form";
import { cn } from "@/lib/utils";
import { StepButtons } from "./step-buttons";

export function ConclusionForm({
  action,
  initial,
  doctors,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: Record<string, string>;
  doctors: { id: string; name: string }[];
  backHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const v = state.values ?? initial;
  const err = state.errors ?? {};
  return (
    <form key={formKey(state)} action={formAction}>
      {state.message && <Alert variant="error" className="mb-4">{state.message}</Alert>}
      <Card>
        <CardHeader>
          <CardTitle>Kết luận của bác sĩ</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">
              Đủ điều kiện hiến máu? <span className="text-destructive">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "true", label: "Đủ điều kiện", on: "has-[:checked]:border-success has-[:checked]:bg-success/10 has-[:checked]:text-success" },
                { value: "false", label: "Không đủ điều kiện", on: "has-[:checked]:border-destructive has-[:checked]:bg-destructive/10 has-[:checked]:text-destructive" },
              ].map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium has-[:checked]:shadow-sm has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring",
                    o.on,
                  )}
                >
                  <input type="radio" name="eligible" value={o.value} defaultChecked={v.eligible === o.value} className="size-4 accent-[var(--primary)]" />
                  {o.label}
                </label>
              ))}
            </div>
            {err.eligible && <p className="mt-1 text-xs text-destructive">{err.eligible}</p>}
          </fieldset>
          <Field
            label="Bác sĩ kết luận"
            htmlFor="doctorId"
            error={err.doctorId}
            required
            hint="Tên bác sĩ hiện trên kết quả gửi người hiến."
            className="max-w-md"
          >
            <Select id="doctorId" name="doctorId" defaultValue={v.doctorId ?? ""} aria-invalid={err.doctorId ? true : undefined}>
              <option value="">Chọn bác sĩ…</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kết luận" htmlFor="conclusion" error={err.conclusion}>
            <Textarea id="conclusion" name="conclusion" defaultValue={v.conclusion ?? ""} />
          </Field>
          <Field
            label="Ghi chú của bác sĩ"
            htmlFor="doctorNote"
            error={err.doctorNote}
            hint="Người hiến sẽ thấy ghi chú này sau khi kết quả được công bố."
          >
            <Textarea id="doctorNote" name="doctorNote" defaultValue={v.doctorNote ?? ""} />
          </Field>
        </CardContent>
      </Card>
      <StepButtons backHref={backHref} last />
    </form>
  );
}
