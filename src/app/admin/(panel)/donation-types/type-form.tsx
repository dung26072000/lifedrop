"use client";

import { useActionState } from "react";
import { Input, Label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { saveDonationType } from "./actions";

export function TypeForm({
  type,
}: {
  type?: { id: string; name: string; intervalDays: number; active: boolean; count: number };
}) {
  const [state, action] = useActionState(saveDonationType.bind(null, type?.id ?? null), {});
  const v = state.values;
  const name = v?.name ?? type?.name ?? "";
  const days = v?.intervalDays ?? (type ? String(type.intervalDays) : "");
  const active = v ? v.active === "on" : (type?.active ?? true);
  const prefix = type?.id ?? "new";

  return (
    <form key={formKey(state)} action={action} className="grid items-start gap-3 px-5 py-4 sm:grid-cols-[1fr_9rem_auto_auto]">
      <div className="grid gap-1">
        <Label htmlFor={`${prefix}-name`} className="sr-only">
          Tên loại hiến
        </Label>
        <Input id={`${prefix}-name`} name="name" defaultValue={name} placeholder="Tên loại hiến" required />
        {state.errors?.name && <p className="text-xs text-destructive">{state.errors.name}</p>}
        {type && <p className="text-xs text-muted-foreground">{type.count} lượt hiến đã dùng</p>}
      </div>
      <div className="grid gap-1">
        <Label htmlFor={`${prefix}-days`} className="sr-only">
          Số ngày chờ hiến lại
        </Label>
        <div className="relative">
          <Input id={`${prefix}-days`} name="intervalDays" type="number" min={1} defaultValue={days} className="pr-12" required />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">ngày</span>
        </div>
        {state.errors?.intervalDays && <p className="text-xs text-destructive">{state.errors.intervalDays}</p>}
      </div>
      <label className="flex h-10 items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={active} className="size-4 accent-[var(--primary)]" />
        Đang dùng
      </label>
      <div className="flex h-10 items-center gap-3">
        <SubmitButton size="sm" variant={type ? "outline" : "default"} pendingText="Đang lưu…">
          {type ? "Lưu" : "Thêm"}
        </SubmitButton>
        {state.ok && <span className="text-xs text-success">{state.message}</span>}
      </div>
    </form>
  );
}
