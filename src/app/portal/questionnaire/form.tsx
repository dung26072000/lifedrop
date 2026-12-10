"use client";

import type { Gender } from "@prisma/client";
import { useActionState, useEffect, useRef } from "react";
import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input } from "@/components/ui";
import { QuestionnaireFields } from "@/components/questionnaire-fields";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { COMMITMENT } from "@/lib/questionnaire";
import { cn } from "@/lib/utils";
import { submitMyQuestionnaire } from "./actions";

export function MyQuestionnaireForm({
  gender,
  initial,
  editing,
}: {
  gender: Gender;
  initial: Record<string, string>;
  editing: boolean;
}) {
  const [state, action] = useActionState(submitMyQuestionnaire, {});
  const v = state.values ?? initial;
  const err = state.errors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  // Phiếu thiếu: đưa màn hình tới ô lỗi đầu tiên (thông báo đầu form có thể nằm ngoài màn hình).
  useEffect(() => {
    if (!state.errors) return;
    const first = formRef.current?.querySelector<HTMLElement>("[data-invalid]");
    if (!first) return;
    first.scrollIntoView({ block: "center", behavior: "smooth" });
    first.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")?.focus({ preventScroll: true });
  }, [state]);

  return (
    <form ref={formRef} key={formKey(state)} action={action} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Thông tin cá nhân</CardTitle>
          <CardDescription>Kiểm tra và cập nhật nếu có thay đổi. Thông tin này được lưu vào hồ sơ của bạn.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {/* Đúng các ô của phiếu BM01 mà người hiến tự ghi */}
          <Field label="Nghề nghiệp" htmlFor="occupation" error={err.occupation}>
            <Input id="occupation" name="occupation" defaultValue={v.occupation ?? ""} />
          </Field>
          <Field label="Cơ quan / Trường, lớp" htmlFor="workplace" error={err.workplace}>
            <Input id="workplace" name="workplace" defaultValue={v.workplace ?? ""} />
          </Field>
          <Field label="Địa chỉ thường trú" htmlFor="address" error={err.address} className="sm:col-span-2">
            <Input id="address" name="address" defaultValue={v.address ?? ""} />
          </Field>
          <Field
            label="Địa chỉ liên lạc"
            htmlFor="contactAddress"
            error={err.contactAddress}
            hint="Bỏ trống nếu giống địa chỉ thường trú"
            className="sm:col-span-2"
          >
            <Input id="contactAddress" name="contactAddress" defaultValue={v.contactAddress ?? ""} />
          </Field>
          <Field label="Số điện thoại liên hệ" htmlFor="phone" error={err.phone} required>
            <Input id="phone" name="phone" type="tel" defaultValue={v.phone ?? ""} aria-invalid={err.phone ? true : undefined} required />
          </Field>
          <Field label="Nơi cấp CCCD" htmlFor="cccdIssuedPlace" error={err.cccdIssuedPlace}>
            <Input id="cccdIssuedPlace" name="cccdIssuedPlace" defaultValue={v.cccdIssuedPlace ?? ""} maxLength={200} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dành cho người hiến máu</CardTitle>
          <CardDescription>Vui lòng trả lời tất cả các câu hỏi bằng cách chọn Có hoặc Không.</CardDescription>
        </CardHeader>
        <CardContent>
          <QuestionnaireFields gender={gender} values={v} errors={err} />
        </CardContent>
      </Card>

      <Card className={cn(err.commit && "border-destructive")} data-invalid={err.commit ? "" : undefined}>
        <CardContent className="grid gap-3 pt-5">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              name="commit"
              id="commit"
              defaultChecked={v.commit === "on"}
              className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
            />
            <span>{COMMITMENT}</span>
          </label>
          {err.commit && <p className="text-xs text-destructive">{err.commit}</p>}
          {state.message && <Alert variant="error">{state.message}</Alert>}
          <div>
            <SubmitButton size="lg" pendingText="Đang gửi…">
              {editing ? "Lưu thay đổi" : "Gửi phiếu đăng ký"}
            </SubmitButton>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
