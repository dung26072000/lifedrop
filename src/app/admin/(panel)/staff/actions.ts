"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { requireAdmin } from "@/lib/session";
import { passwordSchema, staffSchema } from "@/lib/validators";

export async function createStaff(_: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = staffSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const { password, ...rest } = parsed.data;
  try {
    await db.staffUser.create({ data: { ...rest, passwordHash: await bcrypt.hash(password, 10) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { errors: { email: "Email đã được dùng" }, values: safeValues(formData) };
    }
    throw e;
  }
  revalidatePath("/admin/staff");
  return { ok: true, message: `Đã tạo tài khoản ${rest.email}.` };
}

export async function toggleStaffActive(id: string) {
  const admin = await requireAdmin();
  if (id === admin.id) return; // không tự khoá chính mình
  const user = await db.staffUser.findUnique({ where: { id } });
  if (!user) return;
  await db.staffUser.update({ where: { id }, data: { active: !user.active } });
  revalidatePath("/admin/staff");
}

export async function setStaffRole(id: string, formData: FormData) {
  const admin = await requireAdmin();
  const role = formData.get("role");
  if (id === admin.id || (role !== "ADMIN" && role !== "STAFF")) return;
  await db.staffUser.update({ where: { id }, data: { role } });
  revalidatePath("/admin/staff");
}

export async function resetStaffPassword(id: string, _: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = passwordSchema.safeParse(formData.get("password"));
  if (!parsed.success) return { errors: { password: parsed.error.issues[0].message } };
  await db.staffUser.update({ where: { id }, data: { passwordHash: await bcrypt.hash(parsed.data, 10) } });
  return { ok: true, message: "Đã đặt mật khẩu mới." };
}
