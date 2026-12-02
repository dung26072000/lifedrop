import "server-only";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canEditDonation } from "@/lib/permissions";
import { requireStaff } from "@/lib/session";

export const STEPS = [
  { n: 1, key: "donor", label: "Người hiến" },
  { n: 2, key: "info", label: "Thông tin hiến" },
  { n: 3, key: "questionnaire", label: "Phiếu đăng ký" },
  { n: 4, key: "clinical", label: "Khám lâm sàng" },
  { n: 5, key: "labs", label: "Xét nghiệm" },
  { n: 6, key: "conclusion", label: "Kết luận" },
] as const;

/** Số bước; lượt hiến có currentStep = LAST_STEP là đã nhập xong. */
export const LAST_STEP = STEPS.length;

export type StepKey = (typeof STEPS)[number]["key"];

export function stepHref(donationId: string, key: StepKey) {
  return key === "donor" ? "/admin/intake" : `/admin/intake/${donationId}/${key}`;
}

/** Bước nên mở khi quay lại nhập tiếp: bước sau bước đã hoàn thành gần nhất. */
export function resumeStep(currentStep: number): StepKey {
  const next = Math.min(Math.max(currentStep + 1, 2), LAST_STEP);
  return STEPS[next - 1].key;
}

/** Lấy lượt hiến đang nhập; chuyển về trang xem nếu người dùng không được sửa. */
export async function getEditableDonation(id: string) {
  const staff = await requireStaff();
  const donation = await db.donation.findUnique({
    where: { id },
    include: { donor: true, donationType: true, labResults: true },
  });
  if (!donation) notFound();
  if (!canEditDonation(staff, donation)) redirect(`/admin/donations/${id}`);
  return { staff, donation };
}
