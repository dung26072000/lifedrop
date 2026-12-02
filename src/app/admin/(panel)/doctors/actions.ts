"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { requireAdmin } from "@/lib/session";
import { doctorSchema } from "@/lib/validators";

/** Tạo mới (id rỗng) hoặc cập nhật bác sĩ. Tắt bác sĩ: không hiện trong danh sách chọn ở lượt mới. */
export async function saveDoctor(id: string | null, _: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = doctorSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  try {
    if (id) await db.doctor.update({ where: { id }, data: parsed.data });
    else await db.doctor.create({ data: parsed.data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { errors: { name: "Tên này đã có trong danh sách" }, values: safeValues(formData) };
    }
    throw e;
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: id ? "Đã lưu." : `Đã thêm “${parsed.data.name}”.` };
}
