"use client";

import type { Gender } from "@prisma/client";
import { useActionState } from "react";
import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, Input } from "@/components/ui";
import { DonorFields } from "@/components/donor-fields";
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
  return (
    <form key={formKey(state)} action={action} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Thông tin liên hệ</CardTitle>
          <CardDescription>Kiểm tra và cập nhật nếu có thay đổi. Thông tin này được lưu vào hồ sơ của bạn.</CardDescription>
        </CardHeader>
        <CardContent>
          <DonorFields values={v} errors={err} show={{ contact: true }} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {/* Nghề nghiệp và đơn vị cũng in trên phiếu */}
            <Field label="Nghề nghiệp" htmlFor="occupation" error={err.occupation}>
              <Input id="occupation" name="occupation" defaultValue={v.occupation ?? ""} />
            </Field>
            <Field label="Đơn vị / Trường" htmlFor="workplace" error={err.workplace}>
              <Input id="workplace" name="workplace" defaultValue={v.workplace ?? ""} />
            </Field>
          </div>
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

      <Card className={cn(err.commit && "border-destructive")}>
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
