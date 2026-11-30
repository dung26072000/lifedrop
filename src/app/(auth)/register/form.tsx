"use client";

import { useActionState } from "react";
import { Alert, Field, Input } from "@/components/ui";
import { DonorFields } from "@/components/donor-fields";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { register } from "../actions";

export function RegisterForm() {
  const [state, action] = useActionState(register, {});
  return (
    <form key={formKey(state)} action={action} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <DonorFields values={state.values} errors={state.errors} show={{ identity: true, contact: true, extra: true }} />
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
