import type {
  BloodGroup,
  DonationAssessment,
  DonationPayment,
  DonationStatus,
  Gender,
  RhFactor,
  ScreeningResult,
  StaffRole,
} from "@prisma/client";

export const GENDER_LABEL: Record<Gender, string> = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác" };

export const BLOOD_GROUPS: BloodGroup[] = ["A", "B", "AB", "O"];

export const RH_LABEL: Record<RhFactor, string> = { POSITIVE: "Rh+", NEGATIVE: "Rh−" };

export function bloodLabel(group?: BloodGroup | null, rh?: RhFactor | null): string {
  if (!group) return "Chưa xác định";
  return `${group}${rh === "POSITIVE" ? "+" : rh === "NEGATIVE" ? "−" : ""}`;
}

export const SCREENING_LABEL: Record<ScreeningResult, string> = {
  PENDING: "Chờ kết quả",
  NEGATIVE: "Âm tính",
  POSITIVE: "Dương tính",
  RECENT_DONOR: "Đã hiến trong 12 tháng",
};

export const SCREENING_TESTS = [
  { key: "hiv", label: "HIV" },
  { key: "hbsag", label: "Viêm gan B (HBsAg)" },
  { key: "hcv", label: "Viêm gan C (HCV)" },
  { key: "syphilis", label: "Giang mai" },
  { key: "malaria", label: "Sốt rét" },
] as const;

export type ScreeningKey = (typeof SCREENING_TESTS)[number]["key"];

export const STATUS_LABEL: Record<DonationStatus, string> = {
  DRAFT: "Chờ duyệt",
  PUBLISHED: "Đã công bố",
};

export const ROLE_LABEL: Record<StaffRole, string> = { ADMIN: "Quản trị", STAFF: "Nhân viên" };

export const PAYMENT_LABEL: Record<DonationPayment, string> = {
  VOLUNTARY: "Tự nguyện",
  PAID: "Tính tiền",
};

/* ---- Kết luận khám (phiếu BM01): hiến được 350 ml / 250 ml, hoặc ngừng hiến ---- */

export type Decision = "350" | "250" | "DEFER";

export const DECISIONS: { value: Decision; label: string }[] = [
  { value: "350", label: "Hiến máu được 350 ml" },
  { value: "250", label: "Hiến máu được 250 ml" },
  { value: "DEFER", label: "Ngừng hiến máu" },
];

/** Giá trị ô chọn kết luận khám từ dữ liệu đã lưu ("" = chưa chọn). */
export function decisionOf(d: {
  assessment: DonationAssessment | null;
  plannedVolumeMl: number | null;
}): Decision | "" {
  if (d.assessment === "DEFER") return "DEFER";
  if (d.assessment === "PROCEED" && (d.plannedVolumeMl === 350 || d.plannedVolumeMl === 250)) {
    return String(d.plannedVolumeMl) as Decision;
  }
  return "";
}

/** Nhãn kết luận khám để hiển thị; null khi chưa có. */
export function decisionLabel(d: {
  assessment: DonationAssessment | null;
  plannedVolumeMl: number | null;
  deferReason?: string | null;
}): string | null {
  if (d.assessment === "DEFER") return `Ngừng hiến máu${d.deferReason ? `: ${d.deferReason}` : ""}`;
  if (d.assessment === "PROCEED") return `Hiến máu được${d.plannedVolumeMl ? ` ${d.plannedVolumeMl} ml` : ""}`;
  return null;
}
