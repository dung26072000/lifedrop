"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { requireAdmin } from "@/lib/session";
import { donationTypeSchema } from "@/lib/validators";

/**
 * Tạo mới (id rỗng) hoặc cập nhật loại hiến.
 * Đổi số ngày chỉ áp dụng cho các lượt hiến nhập/sửa sau này; lượt cũ giữ ngày hiến lại đã tính.
 */
export async function saveDonationType(id: string | null, _: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = donationTypeSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  try {
    if (id) await db.donationType.update({ where: { id }, data: parsed.data });
    else await db.donationType.create({ data: parsed.data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { errors: { name: "Tên loại hiến đã tồn tại" }, values: safeValues(formData) };
    }
    throw e;
  }
  revalidatePath("/admin/donation-types");
  return { ok: true, message: id ? "Đã lưu." : "Đã thêm loại hiến." };
}
