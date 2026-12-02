import type {
  BloodGroup,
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
