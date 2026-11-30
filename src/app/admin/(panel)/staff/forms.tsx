"use client";

import { useActionState, useState } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { createStaff, resetStaffPassword } from "./actions";

export function CreateStaffForm() {
  const [state, action] = useActionState(createStaff, {});
  const v = state.ok ? {} : (state.values ?? {});
  return (
    <form action={action} className="grid gap-4" key={state.ok ? state.message : formKey(state)}>
      {state.message && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <Field label="Họ tên" htmlFor="s-name" error={state.errors?.name} required>
        <Input id="s-name" name="name" defaultValue={v.name} required />
      </Field>
      <Field label="Email đăng nhập" htmlFor="s-email" error={state.errors?.email} required>
        <Input id="s-email" name="email" type="email" defaultValue={v.email} required />
      </Field>
      <Field label="Vai trò" htmlFor="s-role" required>
        <Select id="s-role" name="role" defaultValue={v.role ?? "STAFF"}>
          <option value="STAFF">Nhân viên: nhập người hiến, lượt hiến</option>
          <option value="ADMIN">Quản trị: thêm quyền duyệt, cấu hình</option>
        </Select>
      </Field>
      <Field label="Mật khẩu ban đầu" htmlFor="s-password" error={state.errors?.password} hint="Tối thiểu 8 ký tự" required>
        <Input id="s-password" name="password" type="text" autoComplete="off" required />
      </Field>
      <div>
        <SubmitButton pendingText="Đang tạo…">Tạo tài khoản</SubmitButton>
      </div>
    </form>
  );
}

export function ResetPasswordInline({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(resetStaffPassword.bind(null, id), {});
  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        Đặt lại mật khẩu
      </Button>
    );
  }
  return state.ok ? (
    <span className="text-xs text-success">{state.message}</span>
  ) : (
    <form action={action} className="flex items-start gap-2">
      <div>
        <Input name="password" placeholder="Mật khẩu mới" className="h-8 w-40 text-xs" aria-label="Mật khẩu mới" required />
        {state.errors?.password && <p className="mt-1 text-xs text-destructive">{state.errors.password}</p>}
      </div>
      <SubmitButton size="sm" variant="outline" pendingText="…">
        Lưu
      </SubmitButton>
    </form>
  );
}
