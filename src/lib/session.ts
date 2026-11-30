import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";

/** Nhân viên đang đăng nhập. Kiểm tra lại DB: tài khoản bị khoá sẽ bị đẩy ra. */
export async function requireStaff() {
  const session = await auth();
  if (session?.user.kind !== "staff") redirect("/admin/login");
  const staff = await db.staffUser.findUnique({ where: { id: session.user.id } });
  if (!staff || !staff.active) redirect("/admin/login");
  return staff;
}

export async function requireAdmin() {
  const staff = await requireStaff();
  if (staff.role !== "ADMIN") redirect("/admin?denied=1");
  return staff;
}

export async function requireDonor() {
  const session = await auth();
  if (session?.user.kind !== "donor") redirect("/login");
  const donor = await db.donor.findUnique({ where: { id: session.user.id } });
  if (!donor) redirect("/login");
  return donor;
}
