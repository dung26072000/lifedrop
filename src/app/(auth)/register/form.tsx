"use client";

import { useActionState } from "react";
import { Alert, Field, Input } from "@/components/ui";
import { DonorFields } from "@/components/donor-fields";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { register } from "../actions";

export function RegisterForm() {
  const [state, action] = useActionState(register, {});
  const v = state.values ?? {};
  return (
    <form key={formKey(state)} action={action} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <DonorFields values={state.values} errors={state.errors} show={{ identity: true }} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold text-muted-foreground">Liên hệ</legend>
        <Field label="Số điện thoại" htmlFor="phone" error={state.errors?.phone} required>
          <Input id="phone" name="phone" type="tel" defaultValue={v.phone ?? ""} aria-invalid={state.errors?.phone ? true : undefined} required />
        </Field>
        <Field label="Email" htmlFor="email" error={state.errors?.email} hint="Không bắt buộc. Dùng để lấy lại mật khẩu khi quên">
          <Input id="email" name="email" type="email" defaultValue={v.email ?? ""} aria-invalid={state.errors?.email ? true : undefined} />
        </Field>
        <Field label="Địa chỉ" htmlFor="address" error={state.errors?.address} required className="sm:col-span-2">
          <Input id="address" name="address" defaultValue={v.address ?? ""} aria-invalid={state.errors?.address ? true : undefined} required />
        </Field>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold text-muted-foreground">Mật khẩu</legend>
        <Field label="Mật khẩu" htmlFor="password" error={state.errors?.password} required hint="Tối thiểu 8 ký tự">
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
        </Field>
        <Field label="Nhập lại mật khẩu" htmlFor="confirmPassword" error={state.errors?.confirmPassword} required>
          <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
        </Field>
      </fieldset>
      <SubmitButton pendingText="Đang tạo tài khoản…">Tạo tài khoản</SubmitButton>
    </form>
  );
}
