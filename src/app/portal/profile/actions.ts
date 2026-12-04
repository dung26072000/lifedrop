"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { requireDonor } from "@/lib/session";
import { changePasswordSchema, donorSelfEditSchema } from "@/lib/validators";

export async function updateMyProfile(_: FormState, formData: FormData): Promise<FormState> {
  const donor = await requireDonor();
  const parsed = donorSelfEditSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const d = parsed.data;
  await db.donor.update({
    where: { id: donor.id },
    data: {
      cccdIssuedPlace: d.cccdIssuedPlace ?? null,
      phone: d.phone.replace(/^\+84/, "0"),
      email: d.email ?? null,
      address: d.address ?? null,
      contactAddress: d.contactAddress ?? null,
      landline: d.landline ?? null,
      occupation: d.occupation ?? null,
      workplace: d.workplace ?? null,
      medicalHistory: d.medicalHistory ?? null,
    },
  });
  revalidatePath("/portal", "layout");
  return { ok: true, message: "Đã lưu hồ sơ." };
}

export async function changeMyPassword(_: FormState, formData: FormData): Promise<FormState> {
  const donor = await requireDonor();
  const parsed = changePasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error) };
  if (!donor.passwordHash || !(await bcrypt.compare(parsed.data.currentPassword, donor.passwordHash))) {
    return { errors: { currentPassword: "Mật khẩu hiện tại không đúng" } };
  }
  await db.donor.update({
    where: { id: donor.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.password, 10) },
  });
  return { ok: true, message: "Đã đổi mật khẩu." };
}
