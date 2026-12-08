"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { requestPasswordReset } from "../actions";

export default function ForgotPasswordPage() {
  const [state, action] = useActionState(requestPasswordReset, {});
  return (
    <AuthShell
      title="Quên mật khẩu"
      description="Nhập số CCCD. Link đặt lại mật khẩu sẽ được gửi tới email bạn đã đăng ký."
      footer={
        <Link href="/login" className="inline-block py-2 font-medium text-primary hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      {state.ok ? (
        <Alert variant="success">{state.message}</Alert>
      ) : (
        <form action={action} className="grid gap-4">
          <Field label="Số CCCD" htmlFor="cccd" error={state.errors?.cccd}>
            <Input id="cccd" name="cccd" inputMode="numeric" required />
          </Field>
          <SubmitButton pendingText="Đang gửi…">Gửi link đặt lại</SubmitButton>
          <p className="text-xs text-muted-foreground">
            Chưa khai báo email? Hãy liên hệ nhân viên cơ sở hiến máu để được hỗ trợ.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
