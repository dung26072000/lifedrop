"use client";

import type { Gender } from "@prisma/client";
import { useActionState } from "react";
import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input, Select, Textarea } from "@/components/ui";
import { formKey, type FormState } from "@/lib/form";
import type { LabTestLike } from "@/lib/labs";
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

/** Bước 4: khung "Dành cho cán bộ y tế": xét nghiệm trước hiến, khám lâm sàng, nhận định, người khám, lấy máu. */
export function ClinicalForm({
  action,
  initial,
  preTests,
  labInitial,
  doctors,
  gender,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: Record<string, string>;
  preTests: LabTestLike[];
  labInitial: Record<string, LabRowInit>;
  doctors: DoctorOption[];
  gender: Gender;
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

      {preTests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Xét nghiệm trước hiến máu</CardTitle>
            <CardDescription>Làm tại điểm hiến. Ô để trống được hiểu là chưa có kết quả.</CardDescription>
          </CardHeader>
          <CardContent>
            <LabTable tests={preTests} rowInit={labRowInit(state.values, labInitial)} gender={gender} errors={err} />
          </CardContent>
        </Card>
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
          <CardTitle>Nhận định</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <label className="grid cursor-pointer items-center gap-3 rounded-lg border p-3 has-[:checked]:border-primary has-[:checked]:bg-primary/5 sm:grid-cols-[auto_12rem_1fr]">
            <span className="flex items-center gap-2 text-sm font-medium">
              <input
                type="radio"
                name="assessment"
                value="PROCEED"
                defaultChecked={v.assessment === "PROCEED"}
                className="size-4 accent-[var(--primary)]"
              />
              Dự kiến hiến máu
            </span>
            <span className="relative">
              <Input
                name="plannedVolumeMl"
                type="number"
                inputMode="numeric"
                defaultValue={v.plannedVolumeMl ?? ""}
                aria-label="Lượng dự kiến hiến (ml)"
                aria-invalid={inv("plannedVolumeMl")}
                className="pr-10 tabular-nums"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">ml</span>
            </span>
            {err.plannedVolumeMl && <span className="text-xs text-destructive">{err.plannedVolumeMl}</span>}
          </label>
          <label className="grid cursor-pointer items-start gap-3 rounded-lg border p-3 has-[:checked]:border-destructive has-[:checked]:bg-destructive/5 sm:grid-cols-[auto_1fr]">
            <span className="flex h-10 items-center gap-2 text-sm font-medium">
              <input
                type="radio"
                name="assessment"
                value="DEFER"
                defaultChecked={v.assessment === "DEFER"}
                className="size-4 accent-[var(--primary)]"
              />
              Ngừng hiến máu
            </span>
            <span className="grid gap-1">
              <Input
                name="deferReason"
                defaultValue={v.deferReason ?? ""}
                placeholder="Lí do ngừng hiến"
                aria-label="Lí do ngừng hiến"
                aria-invalid={inv("deferReason")}
              />
              {err.deferReason && <span className="text-xs text-destructive">{err.deferReason}</span>}
            </span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">{doctorSelect("examinerId", "Người khám")}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lấy máu</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Thời điểm lấy máu" htmlFor="collectedAt" error={err.collectedAt}>
            <Input id="collectedAt" name="collectedAt" type="datetime-local" defaultValue={v.collectedAt ?? ""} />
          </Field>
          <Field label="Thể tích máu lấy được (ml)" htmlFor="collectedVolumeMl" error={err.collectedVolumeMl}>
            <Input
              id="collectedVolumeMl"
              name="collectedVolumeMl"
              type="number"
              inputMode="numeric"
              defaultValue={v.collectedVolumeMl ?? ""}
              aria-invalid={inv("collectedVolumeMl")}
              className="tabular-nums"
            />
          </Field>
          {doctorSelect("collectorId", "Người lấy máu")}
          <Field
            label="Theo dõi quá trình tiếp nhận máu"
            htmlFor="collectionNote"
            error={err.collectionNote}
            className="sm:col-span-2 lg:col-span-3"
          >
            <Textarea id="collectionNote" name="collectionNote" defaultValue={v.collectionNote ?? ""} />
          </Field>
        </CardContent>
      </Card>

      <StepButtons backHref={backHref} />
    </form>
  );
}
