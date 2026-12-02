"use client";

import { useActionState, useMemo, useState } from "react";
import { addDays } from "date-fns";
import { Alert, Card, CardContent, Field, Input, Select } from "@/components/ui";
import { formKey, type FormState } from "@/lib/form";
import { PAYMENT_LABEL } from "@/lib/labels";
import { StepButtons } from "./step-buttons";

type TypeOption = { id: string; name: string; intervalDays: number };

export function InfoForm({
  action,
  types,
  initial,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  types: TypeOption[];
  initial: Record<string, string>;
  backHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const v = state.values ?? initial;
  const err = state.errors ?? {};
  const [typeId, setTypeId] = useState(v.donationTypeId ?? "");
  const [date, setDate] = useState(v.donatedAt ?? "");

  const nextDate = useMemo(() => {
    const t = types.find((x) => x.id === typeId);
    if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const [y, m, d] = date.split("-").map(Number);
    const n = addDays(new Date(y, m - 1, d), t.intervalDays);
    return `${String(n.getDate()).padStart(2, "0")}/${String(n.getMonth() + 1).padStart(2, "0")}/${n.getFullYear()} (+${t.intervalDays} ngày)`;
  }, [typeId, date, types]);

  return (
    <form key={formKey(state)} action={formAction}>
      {state.message && <Alert variant="error" className="mb-4">{state.message}</Alert>}
      <Card>
        <CardContent className="grid gap-5 pt-5 sm:grid-cols-2">
          <Field label="Loại hiến" htmlFor="donationTypeId" error={err.donationTypeId} required>
            <Select
              id="donationTypeId"
              name="donationTypeId"
              defaultValue={v.donationTypeId ?? ""}
              onChange={(e) => setTypeId(e.target.value)}
              aria-invalid={err.donationTypeId ? true : undefined}
              required
            >
              <option value="">Chọn…</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.intervalDays} ngày)
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ngày hiến" htmlFor="donatedAt" error={err.donatedAt} required>
            <Input
              id="donatedAt"
              name="donatedAt"
              type="date"
              defaultValue={v.donatedAt ?? ""}
              onChange={(e) => setDate(e.target.value)}
              aria-invalid={err.donatedAt ? true : undefined}
              required
            />
          </Field>
          <Field label="Địa điểm hiến" htmlFor="location" error={err.location}>
            <Input id="location" name="location" defaultValue={v.location ?? ""} />
          </Field>
          <Field label="Lượng máu (ml)" htmlFor="volumeMl" error={err.volumeMl}>
            <Input id="volumeMl" name="volumeMl" type="number" list="volume-options" defaultValue={v.volumeMl ?? ""} />
            <datalist id="volume-options">
              <option value="250" />
              <option value="350" />
              <option value="450" />
            </datalist>
          </Field>
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-medium">
              Hình thức hiến <span className="text-destructive">*</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {(["VOLUNTARY", "PAID"] as const).map((value) => (
                <label
                  key={value}
                  className="flex min-w-36 cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:text-primary has-[:checked]:shadow-sm has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring"
                >
                  <input
                    type="radio"
                    name="payment"
                    value={value}
                    defaultChecked={v.payment === value}
                    className="size-4 accent-[var(--primary)]"
                  />
                  {PAYMENT_LABEL[value]}
                </label>
              ))}
            </div>
            {err.payment && <p className="mt-1 text-xs text-destructive">{err.payment}</p>}
          </fieldset>
          <div className="rounded-lg bg-muted px-4 py-3 text-sm sm:col-span-2">
            Ngày được hiến lại:{" "}
            <span className="font-semibold">{nextDate ?? "chọn loại hiến và ngày hiến"}</span>
          </div>
        </CardContent>
      </Card>
      <StepButtons backHref={backHref} />
    </form>
  );
}
