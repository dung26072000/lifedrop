"use client";

import Link from "next/link";
import { use, useActionState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { resetPassword } from "../../actions";

export default function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [state, action] = useActionState(resetPassword, {});
  return (
    <AuthShell
      title="Đặt lại mật khẩu"
      footer={
        <Link href="/forgot-password" className="font-medium text-primary hover:underline">
          Yêu cầu link mới
        </Link>
      }
    >
      <form action={action} className="grid gap-4">
        {state.message && <Alert variant="error">{state.message}</Alert>}
        <input type="hidden" name="token" value={token} />
        <Field label="Mật khẩu mới" htmlFor="password" error={state.errors?.password} hint="Tối thiểu 8 ký tự">
          <Input id="password" name="password" type="password" autoComplete="new-password" required />
        </Field>
        <Field label="Nhập lại mật khẩu" htmlFor="confirmPassword" error={state.errors?.confirmPassword}>
          <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
        </Field>
        <SubmitButton pendingText="Đang lưu…">Đặt lại mật khẩu</SubmitButton>
      </form>
    </AuthShell>
  );
}
