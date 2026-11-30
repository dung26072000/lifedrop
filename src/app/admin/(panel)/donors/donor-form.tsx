"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert, buttonVariants } from "@/components/ui";
import { DonorFields } from "@/components/donor-fields";
import { SubmitButton } from "@/components/submit-button";
import { formKey, type FormState } from "@/lib/form";

export function DonorForm({
  action,
  initial,
  submitLabel,
  cancelHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: Record<string, string>;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const existingId = state.message?.startsWith("existing:") ? state.message.slice(9) : null;
  return (
    <form key={formKey(state)} action={formAction} className="grid gap-6">
      {existingId ? (
        <Alert variant="error">
          CCCD này đã có hồ sơ.{" "}
          <Link href={`/admin/donors/${existingId}`} className="font-medium underline">
            Mở hồ sơ đó
          </Link>
        </Alert>
      ) : (
        state.message && <Alert variant="error">{state.message}</Alert>
      )}
      <DonorFields values={state.values ?? initial} errors={state.errors} />
      <div className="flex gap-2">
        <SubmitButton pendingText="Đang lưu…">{submitLabel}</SubmitButton>
        <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
          Huỷ
        </Link>
      </div>
    </form>
  );
}
