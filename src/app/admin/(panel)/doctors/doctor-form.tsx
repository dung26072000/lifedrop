"use client";

import { useActionState } from "react";
import { Input, Label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { saveDoctor } from "./actions";

export function DoctorForm({ doctor }: { doctor?: { id: string; name: string; active: boolean; count: number } }) {
  const [state, action] = useActionState(saveDoctor.bind(null, doctor?.id ?? null), {});
  const v = state.values;
  const name = v?.name ?? doctor?.name ?? "";
  const active = v ? v.active === "on" : (doctor?.active ?? true);
  const prefix = doctor?.id ?? "new";

  return (
    <form key={formKey(state)} action={action} className="grid items-start gap-3 px-5 py-4 sm:grid-cols-[1fr_auto_auto]">
      <div className="grid gap-1">
        <Label htmlFor={`${prefix}-name`} className="sr-only">
          Họ tên bác sĩ
        </Label>
        <Input id={`${prefix}-name`} name="name" defaultValue={name} placeholder="Vd. BS. Nguyễn Văn A" required />
        {state.errors?.name && <p className="text-xs text-destructive">{state.errors.name}</p>}
        {doctor && <p className="text-xs text-muted-foreground">{doctor.count} lượt hiến có tên</p>}
      </div>
      <label className="flex h-10 items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={active} className="size-4 accent-[var(--primary)]" />
        Đang làm việc
      </label>
      <div className="flex h-10 items-center gap-3">
        <SubmitButton size="sm" variant={doctor ? "outline" : "default"} pendingText="Đang lưu…">
          {doctor ? "Lưu" : "Thêm"}
        </SubmitButton>
        {state.ok && <span className="text-xs text-success">{state.message}</span>}
      </div>
    </form>
  );
}
