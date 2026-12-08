"use client";

import { useActionState, useState } from "react";
import type { Gender, ScreeningResult } from "@prisma/client";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle, Field, Input, Select } from "@/components/ui";
import { formKey, type FormState } from "@/lib/form";
import { BLOOD_GROUPS } from "@/lib/labels";
import {
  FLAG_LABEL,
  FLAG_VARIANT,
  LAB_GROUPS,
  METHODS,
  flagsOf,
  formatRef,
  hasNumber,
  hasQualitative,
  type LabTestLike,
} from "@/lib/labs";
import { cn } from "@/lib/utils";
import { StepButtons } from "./step-buttons";

/** mi/nat: "on" khi đã tích phương pháp Miễn dịch tự động / NAT. */
export type LabRowInit = { num: string; qual: string; note: string; mi?: string; nat?: string };

export function LabsForm({
  action,
  tests,
  initial,
  blood,
  gender,
  doctors,
  resultCopierId,
  enteredBy,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  tests: LabTestLike[];
  initial: Record<string, LabRowInit>;
  blood: { confirmedBloodGroup: string; confirmedRh: string };
  gender: Gender;
  doctors: { id: string; name: string }[];
  resultCopierId: string;
  /** Tên nhân viên sẽ được ghi là "Người nhập máy tính" khi lưu (tài khoản đang đăng nhập). */
  enteredBy: string;
  backHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const sv = state.values;
  const rowInit = labRowInit(sv, initial);
  const b = sv ? { confirmedBloodGroup: sv.confirmedBloodGroup ?? "", confirmedRh: sv.confirmedRh ?? "" } : blood;

  return (
    <form key={formKey(state)} action={formAction} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <Alert>
        Nhập kết quả nào có trước. Ô để trống được hiểu là <b>chưa có kết quả</b>; bấm “Lưu và thoát” để bổ sung sau.
        Cờ <b>Cao/Thấp</b> tự tính theo khoảng tham chiếu {gender === "FEMALE" ? "cho nữ" : "cho nam"}.
      </Alert>

      {LAB_GROUPS.map((g) => {
        const list = tests.filter((t) => t.group === g.key);
        if (list.length === 0 && g.key !== "PRE_DONATION") return null;
        return (
          <Card key={g.key}>
            <CardHeader>
              <CardTitle>{g.key === "PRE_DONATION" && list.length === 0 ? "Nhóm máu xác nhận" : g.label}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              {g.key === "PRE_DONATION" && (
                <div className="grid max-w-md grid-cols-2 gap-4">
                  <Field label="Nhóm máu ABO xác nhận" htmlFor="confirmedBloodGroup">
                    <Select id="confirmedBloodGroup" name="confirmedBloodGroup" defaultValue={b.confirmedBloodGroup}>
                      <option value="">Chưa xác định</option>
                      {BLOOD_GROUPS.map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Rh xác nhận" htmlFor="confirmedRh">
                    <Select id="confirmedRh" name="confirmedRh" defaultValue={b.confirmedRh}>
                      <option value="">Chưa xác định</option>
                      <option value="POSITIVE">Rh+</option>
                      <option value="NEGATIVE">Rh−</option>
                    </Select>
                  </Field>
                </div>
              )}
              {list.length > 0 && <LabTable tests={list} rowInit={rowInit} gender={gender} errors={state.errors} />}
            </CardContent>
          </Card>
        );
      })}
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label="Người sao KQ xét nghiệm" htmlFor="resultCopierId">
            <Select id="resultCopierId" name="resultCopierId" defaultValue={sv ? (sv.resultCopierId ?? "") : resultCopierId}>
              <option value="">Chọn…</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Người nhập máy tính" htmlFor="enteredBy" hint="Tự ghi theo tài khoản đang đăng nhập khi lưu">
            <Input id="enteredBy" value={enteredBy} readOnly disabled />
          </Field>
        </CardContent>
      </Card>
      <StepButtons backHref={backHref} />
    </form>
  );
}

/** Giá trị ban đầu của một dòng xét nghiệm: giá trị vừa gửi (khi lỗi) hoặc kết quả đã lưu. */
export function labRowInit(sv: Record<string, string> | undefined, initial: Record<string, LabRowInit>) {
  return (id: string): LabRowInit =>
    sv
      ? {
          num: sv[`num_${id}`] ?? "",
          qual: sv[`qual_${id}`] ?? "",
          note: sv[`note_${id}`] ?? "",
          mi: sv[`mi_${id}`] ?? "",
          nat: sv[`nat_${id}`] ?? "",
        }
      : (initial[id] ?? { num: "", qual: "", note: "" });
}

/** Bảng nhập kết quả xét nghiệm (trường num_/qual_/note_/mi_/nat_<id>), dùng ở bước Khám lâm sàng và Xét nghiệm. */
export function LabTable({
  tests,
  rowInit,
  gender,
  errors,
}: {
  tests: LabTestLike[];
  rowInit: (id: string) => LabRowInit;
  gender: Gender;
  errors?: Record<string, string>;
}) {
  const withMethod = tests.some((t) => t.hasMethod);
  return (
    <div className="relative overflow-x-auto rounded-lg border">
      <table className={cn("w-full text-sm", withMethod ? "min-w-[960px]" : "min-w-[760px]")}>
        <thead className="border-b bg-muted/60 text-left text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Xét nghiệm</th>
            <th className="w-44 px-3 py-2 font-medium">Chỉ số</th>
            <th className="w-28 px-3 py-2 font-medium">Tham chiếu</th>
            <th className="w-64 px-3 py-2 font-medium">Âm / Dương</th>
            {withMethod && <th className="w-48 px-3 py-2 font-medium">Phương pháp</th>}
            <th className="px-3 py-2 font-medium">Ghi chú</th>
            <th className="w-28 px-3 py-2 font-medium">Đánh giá</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {tests.map((t) => (
            <LabRow
              key={t.id}
              test={t}
              init={rowInit(t.id)}
              gender={gender}
              withMethod={withMethod}
              error={errors?.[`num_${t.id}`]}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

const QUAL_OPTIONS: { value: ScreeningResult; label: string; on: string }[] = [
  { value: "PENDING", label: "Chờ", on: "bg-muted text-foreground border-input" },
  { value: "NEGATIVE", label: "Âm tính", on: "bg-success/15 text-success border-success/50" },
  { value: "POSITIVE", label: "Dương tính", on: "bg-destructive text-white border-destructive" },
];

function LabRow({
  test,
  init,
  gender,
  withMethod,
  error,
}: {
  test: LabTestLike;
  init: LabRowInit;
  gender: Gender;
  withMethod: boolean;
  error?: string;
}) {
  const [num, setNum] = useState(init.num);
  const [qual, setQual] = useState(init.qual);
  const parsed = num.trim() === "" ? null : Number(num.replace(",", "."));
  const flags = flagsOf(
    test,
    {
      labTestId: test.id,
      numericValue: parsed != null && !Number.isNaN(parsed) ? parsed : null,
      qualitative: (qual || null) as ScreeningResult | null,
    },
    gender,
  );
  const abnormal = flags.some((f) => f === "LOW" || f === "HIGH" || f === "POSITIVE");

  return (
    <tr className={cn(abnormal && "bg-destructive/5")}>
      <td className="px-3 py-2 font-medium">{test.name}</td>
      <td className="px-3 py-2">
        {hasNumber(test) ? (
          <div>
            <div className="relative">
              <Input
                name={`num_${test.id}`}
                value={num}
                onChange={(e) => setNum(e.target.value)}
                inputMode="decimal"
                aria-label={`Chỉ số ${test.name}`}
                aria-invalid={error ? true : undefined}
                className={cn("h-9 pr-14 tabular-nums", test.unit && "pr-14")}
              />
              {test.unit && (
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                  {test.unit}
                </span>
              )}
            </div>
            {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-3 py-2 text-muted-foreground tabular-nums">{formatRef(test, gender)}</td>
      <td className="px-3 py-2">
        {test.allowRecentDonor ? (
          // HBsAg test nhanh: chọn kết quả, có thêm "Đã hiến trong 12 tháng" (bỏ qua xét nghiệm)
          <Select
            name={`qual_${test.id}`}
            value={qual === "PENDING" ? "" : qual}
            onChange={(e) => setQual(e.target.value)}
            aria-label={`Kết quả ${test.name}`}
            className="h-9"
          >
            <option value="">Chọn kết quả…</option>
            <option value="NEGATIVE">Âm tính</option>
            <option value="POSITIVE">Dương tính</option>
            <option value="RECENT_DONOR">Đã hiến trong 12 tháng</option>
          </Select>
        ) : hasQualitative(test) ? (
          <fieldset className="flex gap-1">
            <legend className="sr-only">Kết luận {test.name}</legend>
            {QUAL_OPTIONS.map((o) => (
              <label
                key={o.value}
                className={cn(
                  "cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring",
                  (qual || "PENDING") === o.value ? o.on : "bg-card text-muted-foreground hover:bg-muted",
                )}
              >
                <input
                  type="radio"
                  name={`qual_${test.id}`}
                  value={o.value}
                  checked={(qual || "PENDING") === o.value}
                  onChange={() => setQual(o.value)}
                  className="sr-only"
                />
                {o.label}
              </label>
            ))}
          </fieldset>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      {withMethod && (
        <td className="px-3 py-2">
          {test.hasMethod ? (
            <fieldset className="grid gap-1">
              <legend className="sr-only">Phương pháp {test.name}</legend>
              {METHODS.map((m) => (
                <label key={m.key} className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    name={`${m.key}_${test.id}`}
                    defaultChecked={init[m.key] === "on"}
                    className="size-4 accent-[var(--primary)]"
                  />
                  {m.label}
                </label>
              ))}
            </fieldset>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </td>
      )}
      <td className="px-3 py-2">
        <Input name={`note_${test.id}`} defaultValue={init.note} className="h-9" aria-label={`Ghi chú ${test.name}`} />
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap gap-1">
          {flags.map((f) => (
            <Badge key={f} variant={FLAG_VARIANT[f]}>
              {FLAG_LABEL[f]}
            </Badge>
          ))}
        </div>
      </td>
    </tr>
  );
}
