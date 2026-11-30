"use client";

import { useActionState } from "react";
import { Alert, Card, CardContent, Field, Input, Textarea } from "@/components/ui";
import { formKey, type FormState } from "@/lib/form";
import { StepButtons } from "./step-buttons";

const FIELDS = [
  { name: "weightKg", label: "Cân nặng", unit: "kg", step: "0.1" },
  { name: "pulse", label: "Mạch", unit: "lần/phút", step: "1" },
  { name: "bpSystolic", label: "Huyết áp tâm thu", unit: "mmHg", step: "1" },
  { name: "bpDiastolic", label: "Huyết áp tâm trương", unit: "mmHg", step: "1" },
  { name: "temperature", label: "Nhiệt độ", unit: "°C", step: "0.1" },
];

export function ClinicalForm({
  action,
  initial,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: Record<string, string>;
  backHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const v = state.values ?? initial;
  const err = state.errors ?? {};
  return (
    <form key={formKey(state)} action={formAction}>
      {state.message && <Alert variant="error" className="mb-4">{state.message}</Alert>}
      <Card>
        <CardContent className="grid gap-5 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((f) => (
            <Field key={f.name} label={`${f.label} (${f.unit})`} htmlFor={f.name} error={err[f.name]}>
              <Input
                id={f.name}
                name={f.name}
                type="number"
                inputMode="decimal"
                step={f.step}
                defaultValue={v[f.name] ?? ""}
                aria-invalid={err[f.name] ? true : undefined}
                className="h-11 text-base tabular-nums"
              />
            </Field>
          ))}
          <Field label="Tình trạng sức khoẻ chung" htmlFor="generalHealth" error={err.generalHealth} className="sm:col-span-2 lg:col-span-3">
            <Textarea id="generalHealth" name="generalHealth" defaultValue={v.generalHealth ?? ""} />
          </Field>
        </CardContent>
      </Card>
      <StepButtons backHref={backHref} />
    </form>
  );
}
