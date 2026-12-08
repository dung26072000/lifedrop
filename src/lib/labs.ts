import type { Gender, LabGroup, LabResultType, LabTest, ScreeningResult } from "@prisma/client";

export const LAB_GROUPS: { key: LabGroup; label: string }[] = [
  { key: "PRE_DONATION", label: "Trước hiến (tại điểm hiến)" },
  { key: "HEMATOLOGY", label: "Huyết học (công thức máu)" },
  { key: "SCREENING", label: "Sàng lọc sau hiến (phòng xét nghiệm)" },
];

export const RESULT_TYPE_LABEL: Record<LabResultType, string> = {
  NUMERIC: "Chỉ số",
  QUALITATIVE: "Âm/Dương",
  BOTH: "Chỉ số + Âm/Dương",
};

export type LabTestLike = Pick<
  LabTest,
  "id" | "name" | "group" | "resultType" | "unit" | "refLow" | "refHigh" | "refLowFemale" | "refHighFemale"
> &
  Partial<Pick<LabTest, "hasMethod" | "allowRecentDonor">>;
export type LabResultLike = {
  labTestId: string;
  numericValue: number | null;
  qualitative: ScreeningResult | null;
  methodImmuno?: boolean;
  methodNat?: boolean;
  note?: string | null;
};
export type Flag = "LOW" | "HIGH" | "NORMAL" | "POSITIVE" | "NEGATIVE" | "PENDING" | "MISSING" | "SKIPPED";

/** "Đã hiến trong 12 tháng": bỏ qua xét nghiệm này (coi như đã có kết quả, không cảnh báo). */
export const isSkipped = (r: Pick<LabResultLike, "qualitative"> | undefined) => r?.qualitative === "RECENT_DONOR";

/** Nhãn phương pháp xét nghiệm, vd "MDTĐ + NAT"; null khi chưa chọn. */
export function methodLabel(r: Pick<LabResultLike, "methodImmuno" | "methodNat"> | undefined): string | null {
  const m = [r?.methodImmuno ? "MDTĐ" : null, r?.methodNat ? "NAT" : null].filter(Boolean);
  return m.length ? m.join(" + ") : null;
}

export const METHODS = [
  { key: "mi", field: "methodImmuno", label: "Miễn dịch tự động", short: "MDTĐ" },
  { key: "nat", field: "methodNat", label: "NAT", short: "NAT" },
] as const;

export const hasNumber = (t: Pick<LabTest, "resultType">) => t.resultType !== "QUALITATIVE";
export const hasQualitative = (t: Pick<LabTest, "resultType">) => t.resultType !== "NUMERIC";

/** Khoảng tham chiếu theo giới tính: nữ dùng khoảng riêng nếu có, không thì dùng khoảng chung. */
export function refRange(test: LabTestLike, gender?: Gender | null) {
  const female = gender === "FEMALE";
  return {
    low: (female ? test.refLowFemale : null) ?? test.refLow,
    high: (female ? test.refHighFemale : null) ?? test.refHigh,
  };
}

const fmt = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 3 });

export function formatRef(test: LabTestLike, gender?: Gender | null): string {
  if (!hasNumber(test)) return "Âm tính";
  const { low, high } = refRange(test, gender);
  if (low != null && high != null) return `${fmt(low)} – ${fmt(high)}`;
  if (low != null) return `≥ ${fmt(low)}`;
  if (high != null) return `≤ ${fmt(high)}`;
  return "—";
}

/** Đánh giá một chỉ số so với khoảng tham chiếu. */
export function numericFlag(test: LabTestLike, value: number | null | undefined, gender?: Gender | null) {
  if (value == null || Number.isNaN(value)) return null;
  const { low, high } = refRange(test, gender);
  if (low != null && value < low) return "LOW" as const;
  if (high != null && value > high) return "HIGH" as const;
  return "NORMAL" as const;
}

/** Các cờ của một dòng kết quả (một xét nghiệm "cả hai" có thể có cả cờ chỉ số lẫn Âm/Dương). */
export function flagsOf(test: LabTestLike, result: LabResultLike | undefined, gender?: Gender | null): Flag[] {
  if (isSkipped(result)) return ["SKIPPED"];
  const flags: Flag[] = [];
  const num = hasNumber(test) ? numericFlag(test, result?.numericValue, gender) : null;
  const qual = hasQualitative(test) ? (result?.qualitative ?? null) : null;
  if (qual === "POSITIVE") flags.push("POSITIVE");
  if (num === "LOW" || num === "HIGH") flags.push(num);
  if (flags.length) return flags;
  if (!isComplete(test, result)) return [qual === "PENDING" ? "PENDING" : "MISSING"];
  return [qual === "NEGATIVE" && !num ? "NEGATIVE" : "NORMAL"];
}

/** Đã có đủ kết quả: có chỉ số (nếu cần) và đã chọn Âm/Dương (nếu cần). */
export function isComplete(test: LabTestLike, result: LabResultLike | undefined) {
  if (!result) return false;
  if (isSkipped(result)) return true;
  if (hasNumber(test) && result.numericValue == null) return false;
  if (hasQualitative(test) && (result.qualitative == null || result.qualitative === "PENDING")) return false;
  return true;
}

export type LabSummary = {
  total: number;
  missing: number;
  abnormal: number;
  positive: number;
  /** Trạng thái chung: POSITIVE > ABNORMAL > PENDING > OK */
  status: "POSITIVE" | "ABNORMAL" | "PENDING" | "OK" | "NONE";
};

/**
 * Tóm tắt kết quả một lượt hiến.
 * `tests` = các xét nghiệm áp dụng cho lượt hiến này (xem `testsForDonation`).
 */
export function labSummary(tests: LabTestLike[], results: LabResultLike[], gender?: Gender | null): LabSummary {
  const byTest = new Map(results.map((r) => [r.labTestId, r]));
  let missing = 0;
  let abnormal = 0;
  let positive = 0;
  for (const t of tests) {
    const flags = flagsOf(t, byTest.get(t.id), gender);
    if (flags.includes("POSITIVE")) positive++;
    if (flags.includes("LOW") || flags.includes("HIGH")) abnormal++;
    if (!isComplete(t, byTest.get(t.id))) missing++;
  }
  const status =
    tests.length === 0 ? "NONE" : positive ? "POSITIVE" : abnormal ? "ABNORMAL" : missing ? "PENDING" : "OK";
  return { total: tests.length, missing, abnormal, positive, status };
}

/**
 * Xét nghiệm áp dụng cho một lượt hiến: các xét nghiệm đang dùng,
 * cộng thêm xét nghiệm đã tắt nhưng lượt hiến này đã có kết quả.
 */
export function testsForDonation<T extends LabTestLike & { active: boolean; sortOrder: number }>(
  catalog: T[],
  results: LabResultLike[],
): T[] {
  const used = new Set(results.map((r) => r.labTestId));
  return catalog
    .filter((t) => t.active || used.has(t.id))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export const FLAG_LABEL: Record<Flag, string> = {
  LOW: "Thấp",
  HIGH: "Cao",
  NORMAL: "Bình thường",
  POSITIVE: "Dương tính",
  NEGATIVE: "Âm tính",
  PENDING: "Chờ kết quả",
  MISSING: "Chưa có",
  SKIPPED: "Bỏ qua",
};

export const FLAG_VARIANT: Record<Flag, "success" | "warning" | "destructive" | "secondary"> = {
  LOW: "warning",
  HIGH: "warning",
  NORMAL: "success",
  NEGATIVE: "success",
  POSITIVE: "destructive",
  PENDING: "secondary",
  MISSING: "secondary",
  SKIPPED: "secondary",
};

export function formatNumber(n: number | null | undefined) {
  return n == null ? "" : fmt(n);
}
