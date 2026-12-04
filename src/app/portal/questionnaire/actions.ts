"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { parseQuestionnaireForm } from "@/lib/questionnaire";
import { requireDonor } from "@/lib/session";
import { donorSelfEditSchema } from "@/lib/validators";

/** Thông tin cá nhân trên phiếu BM01 mà người hiến tự sửa được. */
const personalSchema = donorSelfEditSchema.pick({
  occupation: true,
  workplace: true,
  address: true,
  contactAddress: true,
  phone: true,
  cccdIssuedPlace: true,
});

/**
 * Người hiến gửi phiếu đăng ký trước khi đi hiến.
 * Mỗi lúc chỉ có một phiếu chờ (chưa gắn vào lượt hiến): gửi lại thì sửa phiếu đó.
 * Thông tin cá nhân trên phiếu được lưu luôn vào hồ sơ.
 */
export async function submitMyQuestionnaire(_: FormState, formData: FormData): Promise<FormState> {
  const donor = await requireDonor();
  const raw = formToObject(formData);
  const personal = personalSchema.safeParse(raw);
  const answers = parseQuestionnaireForm(raw, donor.gender);
  const errors: Record<string, string> = {
    ...(personal.success ? {} : zodErrors(personal.error)),
    ...(answers.ok ? {} : answers.errors),
  };
  if (raw.commit !== "on") errors.commit = "Vui lòng tích xác nhận trước khi gửi phiếu";
  if (!personal.success || !answers.ok || errors.commit) {
    return {
      errors,
      values: safeValues(formData),
      message: "Phiếu chưa đầy đủ. Vui lòng kiểm tra các ô được đánh dấu đỏ.",
    };
  }

  const p = personal.data;
  const pending = await db.donorQuestionnaire.findFirst({
    where: { donorId: donor.id, donationId: null },
    orderBy: { updatedAt: "desc" },
  });
  await db.$transaction([
    db.donor.update({
      where: { id: donor.id },
      data: {
        phone: p.phone.replace(/^\+84/, "0"),
        cccdIssuedPlace: p.cccdIssuedPlace ?? null,
        address: p.address ?? null,
        contactAddress: p.contactAddress ?? null,
        occupation: p.occupation ?? null,
        workplace: p.workplace ?? null,
      },
    }),
    pending
      ? db.donorQuestionnaire.update({ where: { id: pending.id }, data: answers.data })
      : db.donorQuestionnaire.create({ data: { donorId: donor.id, source: "ONLINE", ...answers.data } }),
  ]);
  revalidatePath("/portal", "layout");
  redirect("/portal/questionnaire?sent=1");
}
