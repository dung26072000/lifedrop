"use client";

import { useActionState } from "react";
import { Alert, Field, Input } from "@/components/ui";
import { DonorFields } from "@/components/donor-fields";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { changeMyPassword, updateMyProfile } from "./actions";

export function ProfileForm({ initial }: { initial: Record<string, string> }) {
  const [state, action] = useActionState(updateMyProfile, {});
  return (
    <form key={formKey(state)} action={action} className="grid gap-5">
      {state.message && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <DonorFields
        values={state.values ?? initial}
        errors={state.errors}
        show={{ contact: true, extra: true }}
      />
      <div>
        <SubmitButton pendingText="Đang lưu…">Lưu thay đổi</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changeMyPassword, {});
  return (
    <form action={action} className="grid gap-4">
      {state.message && <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <Field label="Mật khẩu hiện tại" htmlFor="currentPassword" error={state.errors?.currentPassword}>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="Mật khẩu mới" htmlFor="password" error={state.errors?.password} hint="Tối thiểu 8 ký tự">
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Nhập lại mật khẩu mới" htmlFor="confirmPassword" error={state.errors?.confirmPassword}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      <div>
        <SubmitButton variant="outline" pendingText="Đang lưu…">
          Đổi mật khẩu
        </SubmitButton>
      </div>
    </form>
  );
}
