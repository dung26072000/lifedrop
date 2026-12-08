import "server-only";
import type { DonationAssessment, Gender } from "@prisma/client";
import { db } from "@/lib/db";
import { LAST_STEP } from "@/app/admin/(panel)/intake/data";
import { labSummary, testsForDonation, type LabResultLike } from "@/lib/labs";
import { flaggedAnswers, readQuestionnaire } from "@/lib/questionnaire";

/** Lượt hiến chờ duyệt được tự động công bố sau khoảng này (tính từ lần lưu bước Kết luận gần nhất). */
export const AUTO_PUBLISH_DELAY_MS = 2 * 60 * 60 * 1000;

type CatalogTest = Parameters<typeof testsForDonation>[0][number];

export type AutoPublishInput = {
  currentStep: number;
  concludedAt: Date | null;
  assessment: DonationAssessment | null;
  plannedVolumeMl: number | null;
  eligible: boolean | null;
  labResults: LabResultLike[];
  questionnaire: { answers: unknown; details: unknown } | null;
  donor: { gender: Gender };
};

/**
 * Lượt hiến có đủ điều kiện tự động duyệt không (chưa xét thời gian chờ).
 * Điều kiện: đã kết luận, đủ kết quả XN và không có Cao/Thấp/Dương tính,
 * kết luận khám hiến được 350/250 ml, bác sĩ kết luận đủ điều kiện, phiếu đăng ký không có câu "Có".
 */
export function autoPublishCheck(d: AutoPublishInput, catalog: CatalogTest[]): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (d.currentStep < LAST_STEP || !d.concludedAt) reasons.push("chưa lưu bước Kết luận");
  const s = labSummary(testsForDonation(catalog, d.labResults), d.labResults, d.donor.gender);
  if (s.positive) reasons.push("có xét nghiệm dương tính");
  if (s.abnormal) reasons.push("có chỉ số Cao/Thấp");
  if (s.missing) reasons.push(`còn ${s.missing} xét nghiệm chưa có kết quả`);
  if (d.assessment !== "PROCEED" || (d.plannedVolumeMl !== 350 && d.plannedVolumeMl !== 250)) {
    reasons.push(d.assessment === "DEFER" ? "kết luận khám ngừng hiến" : "chưa kết luận khám 350/250 ml");
  }
  if (d.eligible !== true) reasons.push(d.eligible === false ? "bác sĩ kết luận không đủ điều kiện" : "bác sĩ chưa kết luận");
  if (d.questionnaire) {
    const n = flaggedAnswers(readQuestionnaire(d.questionnaire)).length;
    if (n) reasons.push(`phiếu đăng ký có ${n} câu trả lời "Có"`);
  }
  return { ok: reasons.length === 0, reasons };
}

/** Thời điểm sẽ tự động duyệt (null khi chưa lưu bước Kết luận). */
export function autoPublishAt(concludedAt: Date | null): Date | null {
  return concludedAt ? new Date(concludedAt.getTime() + AUTO_PUBLISH_DELAY_MS) : null;
}

let running: Promise<number> | null = null;

/**
 * Công bố các lượt chờ duyệt đã qua 2 tiếng kể từ lần lưu Kết luận và đủ điều kiện.
 * Chạy định kỳ (src/instrumentation.ts) và khi mở trang Tổng quan / Lượt hiến. Trả về số lượt đã duyệt.
 */
export function runAutoPublish(): Promise<number> {
  running ??= doRun().finally(() => {
    running = null;
  });
  return running;
}

async function doRun(): Promise<number> {
  const due = await db.donation.findMany({
    where: { status: "DRAFT", concludedAt: { lte: new Date(Date.now() - AUTO_PUBLISH_DELAY_MS) } },
    include: { labResults: true, questionnaire: true, donor: { select: { gender: true } } },
  });
  if (due.length === 0) return 0;
  const catalog = await db.labTest.findMany();
  const ids = due.filter((d) => autoPublishCheck(d, catalog).ok).map((d) => d.id);
  if (ids.length === 0) return 0;
  const res = await db.donation.updateMany({
    where: { id: { in: ids }, status: "DRAFT" },
    data: { status: "PUBLISHED", publishedAt: new Date(), publishedById: null, autoPublished: true },
  });
  return res.count;
}
