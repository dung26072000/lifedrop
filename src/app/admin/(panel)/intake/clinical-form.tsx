"use client";

import type { Gender } from "@prisma/client";
import { useActionState } from "react";
import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, Select, Textarea } from "@/components/ui";
import { formKey, type FormState } from "@/lib/form";
import { DECISIONS } from "@/lib/labels";
import type { LabTestLike } from "@/lib/labs";
import { cn } from "@/lib/utils";
import { LabTable, labRowInit, type LabRowInit } from "./labs-form";
import { StepButtons } from "./step-buttons";

const FIELDS = [
  { name: "weightKg", label: "Cân nặng", unit: "kg", step: "0.1" },
  { name: "pulse", label: "Mạch", unit: "lần/phút", step: "1" },
  { name: "bpSystolic", label: "Huyết áp tâm thu", unit: "mmHg", step: "1" },
  { name: "bpDiastolic", label: "Huyết áp tâm trương", unit: "mmHg", step: "1" },
  { name: "temperature", label: "Nhiệt độ", unit: "°C", step: "0.1" },
];

export type DoctorOption = { id: string; name: string };

/**
 * Bước 4: khung "Dành cho cán bộ y tế" của phiếu BM01, theo đúng thứ tự trên phiếu:
 * khám lâm sàng, kết luận (350/250 ml hoặc ngừng hiến) + người khám, xét nghiệm trước hiến + người XN, lấy máu.
 */
export function ClinicalForm({
  action,
  initial,
  preTests,
  labInitial,
  doctors,
  gender,
  collectedDate,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: Record<string, string>;
  preTests: LabTestLike[];
  labInitial: Record<string, LabRowInit>;
  doctors: DoctorOption[];
  gender: Gender;
  /** Ngày hiến (bước 2), cũng là ngày lấy máu. */
  collectedDate: string;
  backHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const v = state.values ?? initial;
  const err = state.errors ?? {};
  const inv = (k: string) => (err[k] ? true : undefined);

  const doctorSelect = (name: string, label: string) => (
    <Field label={label} htmlFor={name} error={err[name]}>
      <Select id={name} name={name} defaultValue={v[name] ?? ""}>
        <option value="">Chọn…</option>
        {doctors.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
    </Field>
  );

  return (
    <form key={formKey(state)} action={formAction} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}
      {doctors.length === 0 && (
        <Alert>Chưa có bác sĩ nào trong danh sách. Quản trị viên thêm ở menu &quot;Bác sĩ&quot;.</Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Khám lâm sàng</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((f) => (
            <Field key={f.name} label={`${f.label} (${f.unit})`} htmlFor={f.name} error={err[f.name]}>
              <Input
                id={f.name}
                name={f.name}
                type="number"
                inputMode="decimal"
                step={f.step}
                defaultValue={v[f.name] ?? ""}
                aria-invalid={inv(f.name)}
                className="h-11 text-base tabular-nums"
              />
            </Field>
          ))}
          <Field label="Tình trạng lâm sàng" htmlFor="generalHealth" error={err.generalHealth} className="sm:col-span-2 lg:col-span-3">
            <Textarea id="generalHealth" name="generalHealth" defaultValue={v.generalHealth ?? ""} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kết luận</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Kết luận khám">
            {DECISIONS.map((o) => (
              <label
                key={o.value}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-medium",
                  o.value === "DEFER"
                    ? "has-[:checked]:border-destructive has-[:checked]:bg-destructive/5"
                    : "has-[:checked]:border-primary has-[:checked]:bg-primary/5",
                )}
              >
                <input
                  type="radio"
                  name="decision"
                  value={o.value}
                  defaultChecked={v.decision === o.value}
                  className="size-4 accent-[var(--primary)]"
                />
                {o.label}
              </label>
            ))}
          </div>
          <Field label="Lí do ngừng hiến" htmlFor="deferReason" error={err.deferReason} hint="Bắt buộc khi chọn Ngừng hiến máu">
            <Input id="deferReason" name="deferReason" defaultValue={v.deferReason ?? ""} aria-invalid={inv("deferReason")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">{doctorSelect("examinerId", "Người khám")}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Xét nghiệm trước hiến máu</CardTitle>
          <CardDescription>Làm tại điểm hiến. Ô để trống được hiểu là chưa có kết quả.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          {preTests.length > 0 ? (
            <LabTable tests={preTests} rowInit={labRowInit(state.values, labInitial)} gender={gender} errors={err} />
          ) : (
            <p className="text-sm text-muted-foreground">Danh mục chưa có xét nghiệm nhóm &quot;Trước hiến&quot;.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {doctorSelect("hbTesterId", "Người XN (HST, PLT)")}
            {doctorSelect("hbvTesterId", "Người XN (HBV)")}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lấy máu</CardTitle>
          <CardDescription>Ngày lấy máu: {collectedDate} (ngày hiến ở bước Thông tin hiến).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <Field label="Lượng máu (ml)" htmlFor="volumeMl" error={err.volumeMl}>
            <Input
              id="volumeMl"
              name="volumeMl"
              type="number"
              inputMode="numeric"
              defaultValue={v.volumeMl ?? ""}
              aria-invalid={inv("volumeMl")}
              className="tabular-nums"
            />
          </Field>
          {doctorSelect("collectorId", "Người lấy máu")}
          <Field label="Phản ứng" htmlFor="reaction" error={err.reaction} className="sm:col-span-2">
            <Textarea id="reaction" name="reaction" defaultValue={v.reaction ?? ""} />
          </Field>
        </CardContent>
      </Card>

      <StepButtons backHref={backHref} />
    </form>
  );
}
