"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { LAST_STEP } from "../intake/data";

/* Nhập/sửa lượt hiến nằm ở /admin/intake (actions trong intake/actions.ts). */

export async function publishDonation(id: string) {
  const admin = await requireAdmin();
  await db.donation.update({
    where: { id, status: "DRAFT" },
    data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: admin.id, autoPublished: false },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donations/${id}?published=1`);
}

export async function unpublishDonation(id: string) {
  await requireAdmin();
  await db.donation.update({
    where: { id, status: "PUBLISHED" },
    // concludedAt = null: không tự động duyệt lại; lưu lại bước Kết luận thì tính lại 2 tiếng
    data: { status: "DRAFT", publishedAt: null, publishedById: null, autoPublished: false, concludedAt: null },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donations/${id}?unpublished=1`);
}

/** Duyệt hàng loạt (form ở tab Chờ duyệt): chỉ công bố các lượt chờ duyệt đã nhập xong bước Kết luận. */
export async function publishDonations(formData: FormData) {
  const admin = await requireAdmin();
  const ids = formData
    .getAll("ids")
    .filter((x): x is string => typeof x === "string" && x.length > 0)
    .slice(0, 500);
  let count = 0;
  if (ids.length) {
    const res = await db.donation.updateMany({
      where: { id: { in: ids }, status: "DRAFT", currentStep: LAST_STEP },
      data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: admin.id, autoPublished: false },
    });
    count = res.count;
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donations?status=DRAFT&published=${count}`);
}

export async function deleteDonation(id: string) {
  await requireAdmin();
  const d = await db.donation.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donors/${d.donorId}`);
}
