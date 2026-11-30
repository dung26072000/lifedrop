"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

/* Nhập/sửa lượt hiến nằm ở /admin/intake (actions trong intake/actions.ts). */

export async function publishDonation(id: string) {
  const admin = await requireAdmin();
  await db.donation.update({
    where: { id, status: "DRAFT" },
    data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: admin.id },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donations/${id}?published=1`);
}

export async function unpublishDonation(id: string) {
  await requireAdmin();
  await db.donation.update({
    where: { id, status: "PUBLISHED" },
    data: { status: "DRAFT", publishedAt: null, publishedById: null },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donations/${id}?unpublished=1`);
}

export async function deleteDonation(id: string) {
  await requireAdmin();
  const d = await db.donation.delete({ where: { id } });
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  redirect(`/admin/donors/${d.donorId}`);
}
