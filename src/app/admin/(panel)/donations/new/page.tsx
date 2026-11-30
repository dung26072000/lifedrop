import { redirect } from "next/navigation";

/** Đường dẫn cũ: chuyển sang màn hình nhập lượt hiến chia bước. */
export default async function OldNewDonation({ searchParams }: { searchParams: Promise<{ donorId?: string }> }) {
  const { donorId } = await searchParams;
  redirect(donorId ? `/admin/intake/info?donorId=${encodeURIComponent(donorId)}` : "/admin/intake");
}
