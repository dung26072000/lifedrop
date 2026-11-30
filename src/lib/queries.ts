import "server-only";
import { addDays } from "date-fns";
import { db } from "@/lib/db";
import { todayUtc } from "@/lib/dates";

/**
 * Ngày được hiến tiếp theo = ngày muộn nhất trong các nextEligibleDate của những lượt hiến
 * (an toàn khi người hiến có nhiều loại hiến với chu kỳ khác nhau).
 * publishedOnly = true cho phía người hiến: chỉ tính lượt đã công bố.
 */
export async function getNextEligibleDate(donorId: string, publishedOnly: boolean) {
  const agg = await db.donation.aggregate({
    where: { donorId, ...(publishedOnly ? { status: "PUBLISHED" as const } : {}) },
    _max: { nextEligibleDate: true },
  });
  return agg._max.nextEligibleDate ?? null;
}

/**
 * Người hiến đã đến hạn (hoặc sắp đến hạn trong `withinDays` ngày tới) được hiến lại.
 * Tính theo lượt hiến có ngày hiến lại muộn nhất của mỗi người.
 */
export async function getDueDonors(withinDays = 0) {
  const limit = addDays(todayUtc(), withinDays);
  const groups = await db.donation.groupBy({
    by: ["donorId"],
    _max: { nextEligibleDate: true, donatedAt: true },
    having: { nextEligibleDate: { _max: { lte: limit } } },
  });
  if (groups.length === 0) return [];
  const donors = await db.donor.findMany({ where: { id: { in: groups.map((g) => g.donorId) } } });
  const byId = new Map(donors.map((d) => [d.id, d]));
  return groups
    .map((g) => ({
      donor: byId.get(g.donorId)!,
      nextEligibleDate: g._max.nextEligibleDate!,
      lastDonatedAt: g._max.donatedAt!,
    }))
    .filter((r) => r.donor)
    .sort((a, b) => a.nextEligibleDate.getTime() - b.nextEligibleDate.getTime());
}
