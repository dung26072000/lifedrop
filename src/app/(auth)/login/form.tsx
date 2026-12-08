"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert, Field, Input } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { donorLogin } from "../actions";

export function DonorLoginForm() {
  const [state, action] = useActionState(donorLogin, {});
  return (
    <form action={action} className="grid gap-4">
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <Field label="Số CCCD" htmlFor="cccd">
        <Input id="cccd" name="cccd" inputMode="numeric" autoComplete="username" required />
      </Field>
      <Field label="Mật khẩu" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="-mt-2 text-right">
        <Link href="/forgot-password" className="inline-block py-2 text-sm text-primary hover:underline">
          Quên mật khẩu?
        </Link>
      </div>
      <SubmitButton pendingText="Đang đăng nhập…">Đăng nhập</SubmitButton>
    </form>
  );
}
