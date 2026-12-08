"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { requireAdmin } from "@/lib/session";
import { labTestSchema } from "@/lib/validators";

/** Tạo mới (id = null) hoặc sửa một xét nghiệm trong danh mục. */
export async function saveLabTest(id: string | null, _: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = labTestSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const d = parsed.data;
  const numeric = d.resultType !== "QUALITATIVE";
  const data = {
    name: d.name,
    group: d.group,
    resultType: d.resultType,
    // Xét nghiệm chỉ Âm/Dương không có đơn vị, khoảng tham chiếu
    unit: numeric ? (d.unit ?? null) : null,
    refLow: numeric ? (d.refLow ?? null) : null,
    refHigh: numeric ? (d.refHigh ?? null) : null,
    refLowFemale: numeric ? (d.refLowFemale ?? null) : null,
    refHighFemale: numeric ? (d.refHighFemale ?? null) : null,
    sortOrder: d.sortOrder,
    active: d.active,
    // Chỉ xét nghiệm có kết quả Âm/Dương mới dùng phương pháp / "Đã hiến trong 12 tháng"
    hasMethod: d.resultType !== "NUMERIC" && d.hasMethod,
    allowRecentDonor: d.resultType !== "NUMERIC" && d.allowRecentDonor,
  };
  if (id) {
    await db.labTest.update({ where: { id }, data });
  } else {
    await db.labTest.create({ data: { ...data, code: `CUSTOM_${Date.now().toString(36).toUpperCase()}` } });
  }
  revalidatePath("/admin/lab-tests");
  return { ok: true, message: id ? "Đã lưu." : `Đã thêm “${d.name}”.` };
}
