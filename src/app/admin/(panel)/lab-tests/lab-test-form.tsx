"use client";

import { useActionState, useState } from "react";
import type { LabTest } from "@prisma/client";
import { Input, Label, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { LAB_GROUPS, RESULT_TYPE_LABEL } from "@/lib/labs";
import { cn } from "@/lib/utils";
import { saveLabTest } from "./actions";

const str = (v: number | string | null | undefined) => (v == null ? "" : String(v));

/** Một dòng sửa xét nghiệm (hoặc form thêm mới khi không truyền `test`). */
export function LabTestForm({ test, nextOrder }: { test?: LabTest; nextOrder?: number }) {
  const [state, action] = useActionState(saveLabTest.bind(null, test?.id ?? null), {});
  const v = state.ok && !test ? {} : (state.values ?? {});
  const val = (k: keyof LabTest, fallback = "") => v[k] ?? (test ? str(test[k] as never) : fallback);
  const [type, setType] = useState(val("resultType", "NUMERIC"));
  const numeric = type !== "QUALITATIVE";
  const err = state.errors ?? {};
  const p = test?.id ?? "new";

  const small = (name: keyof LabTest, label: string, disabled = false) => (
    <div className="grid gap-1">
      <Label htmlFor={`${p}-${name}`} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={`${p}-${name}`}
        name={name}
        defaultValue={val(name, name === "sortOrder" ? str(nextOrder) : "")}
        inputMode="decimal"
        disabled={disabled}
        className="h-9 tabular-nums"
        aria-invalid={err[name] ? true : undefined}
      />
      {err[name] && <p className="text-xs text-destructive">{err[name]}</p>}
    </div>
  );

  return (
    <form
      key={state.ok && !test ? state.message : formKey(state)}
      action={action}
      className={cn("grid gap-3 px-5 py-4", test && !test.active && "opacity-60")}
    >
      <div className="grid gap-3 md:grid-cols-[1fr_12rem_11rem_6rem]">
        <div className="grid gap-1">
          <Label htmlFor={`${p}-name`} className="text-xs text-muted-foreground">
            Tên xét nghiệm
          </Label>
          <Input id={`${p}-name`} name="name" defaultValue={val("name")} className="h-9 font-medium" required />
          {err.name && <p className="text-xs text-destructive">{err.name}</p>}
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`${p}-group`} className="text-xs text-muted-foreground">
            Nhóm
          </Label>
          <Select id={`${p}-group`} name="group" defaultValue={val("group", "SCREENING")} className="h-9">
            {LAB_GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label.split(" (")[0]}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid gap-1">
          <Label htmlFor={`${p}-type`} className="text-xs text-muted-foreground">
            Kiểu kết quả
          </Label>
          <Select
            id={`${p}-type`}
            name="resultType"
            defaultValue={type}
            onChange={(e) => setType(e.target.value)}
            className="h-9"
          >
            {Object.entries(RESULT_TYPE_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        {small("sortOrder", "Thứ tự")}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {small("unit", "Đơn vị", !numeric)}
        {small("refLow", "Tham chiếu: từ", !numeric)}
        {small("refHigh", "Tham chiếu: đến", !numeric)}
        {small("refLowFemale", "Riêng nữ: từ", !numeric)}
        {small("refHighFemale", "Riêng nữ: đến", !numeric)}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="active"
            defaultChecked={v.active ? v.active === "on" : (test?.active ?? true)}
            className="size-4 accent-[var(--primary)]"
          />
          Đang dùng
        </label>
        {type !== "NUMERIC" && (
          <>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="hasMethod"
                defaultChecked={v.hasMethod ? v.hasMethod === "on" : (test?.hasMethod ?? false)}
                className="size-4 accent-[var(--primary)]"
              />
              Có cột phương pháp (MDTĐ / NAT)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="allowRecentDonor"
                defaultChecked={v.allowRecentDonor ? v.allowRecentDonor === "on" : (test?.allowRecentDonor ?? false)}
                className="size-4 accent-[var(--primary)]"
              />
              Cho chọn “Đã hiến trong 12 tháng”
            </label>
          </>
        )}
        <p className="text-xs text-muted-foreground">
          {numeric ? "Bỏ trống “từ” hoặc “đến” nếu chỉ có một ngưỡng. Bỏ trống phần riêng nữ thì dùng chung." : "Chỉ ghi nhận Âm/Dương tính."}
        </p>
        <div className="ml-auto flex items-center gap-3">
          {state.ok && <span className="text-xs text-success">{state.message}</span>}
          <SubmitButton size="sm" variant={test ? "outline" : "default"} pendingText="Đang lưu…">
            {test ? "Lưu" : "Thêm xét nghiệm"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
