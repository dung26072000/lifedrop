import "server-only";
import type { DonationPayment, DonationStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { addDays, differenceInCalendarDays } from "date-fns";
import { ageFromDob, formatDate, parseDateInput, toDateInput, todayUtc } from "@/lib/dates";
import { GENDER_LABEL, PAYMENT_LABEL, STATUS_LABEL, bloodLabel } from "@/lib/labels";
import { labSummary, testsForDonation, type LabSummary } from "@/lib/labs";

/* ---------- Bộ lọc ---------- */

export type ReportFilters = {
  from: string; // yyyy-mm-dd
  to: string;
  type: string; // id loại hiến, "" = tất cả
  payment: "" | DonationPayment;
  status: "" | DonationStatus;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (v?: string) => !!v && DATE_RE.test(v) && !Number.isNaN(parseDateInput(v).getTime());

export function parseReportFilters(sp: Record<string, string | string[] | undefined>): ReportFilters {
  const get = (k: string) => {
    const v = sp[k];
    return typeof v === "string" ? v.trim() : "";
  };
  const today = todayUtc();
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  let from = validDate(get("from")) ? get("from") : toDateInput(monthStart);
  let to = validDate(get("to")) ? get("to") : toDateInput(today);
  if (from > to) [from, to] = [to, from];
  const payment = get("payment");
  const status = get("status");
  return {
    from,
    to,
    type: get("type"),
    payment: payment === "VOLUNTARY" || payment === "PAID" ? payment : "",
    status: status === "DRAFT" || status === "PUBLISHED" ? status : "",
  };
}

export function filtersToQuery(f: ReportFilters, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ from: f.from, to: f.to });
  if (f.type) q.set("type", f.type);
  if (f.payment) q.set("payment", f.payment);
  if (f.status) q.set("status", f.status);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  return q.toString();
}

export function reportWhere(f: ReportFilters): Prisma.DonationWhereInput {
  return {
    donatedAt: { gte: parseDateInput(f.from), lte: parseDateInput(f.to) },
    ...(f.type ? { donationTypeId: f.type } : {}),
    ...(f.payment ? { payment: f.payment } : {}),
    ...(f.status ? { status: f.status } : {}),
  };
}

/* ---------- Truy vấn ---------- */

export async function getReportData(f: ReportFilters) {
  const [donations, catalog, types] = await Promise.all([
    db.donation.findMany({
      where: reportWhere(f),
      include: { donor: true, donationType: true, labResults: true },
      orderBy: [{ donatedAt: "asc" }, { donor: { fullName: "asc" } }],
    }),
    db.labTest.findMany(),
    db.donationType.findMany({ orderBy: { name: "asc" } }),
  ]);
  const rows = donations.map((d) => {
    const tests = testsForDonation(catalog, d.labResults);
    return { ...d, lab: labSummary(tests, d.labResults, d.donor.gender) };
  });
  return { rows, types };
}

export type ReportRow = Awaited<ReturnType<typeof getReportData>>["rows"][number];

/* ---------- Hiển thị một dòng ---------- */

export function rowBlood(r: ReportRow) {
  return r.confirmedBloodGroup
    ? bloodLabel(r.confirmedBloodGroup, r.confirmedRh)
    : bloodLabel(r.donor.bloodGroup, r.donor.rh);
}

export function eligibleLabel(e: boolean | null) {
  return e === true ? "Đủ điều kiện" : e === false ? "Không đủ" : "Chưa kết luận";
}

export function labStatusLabel(s: LabSummary): string {
  switch (s.status) {
    case "POSITIVE":
      return `Có dương tính (${s.positive})`;
    case "ABNORMAL":
      return `${s.abnormal} chỉ số bất thường` + (s.missing ? ` · thiếu ${s.missing}` : "");
    case "PENDING":
      return `Thiếu ${s.missing}/${s.total}`;
    case "OK":
      return "Bình thường";
    default:
      return "—";
  }
}

/** Các cột dùng chung cho bảng xem trước và file Excel. */
export function rowCells(r: ReportRow) {
  return {
    donatedAt: formatDate(r.donatedAt),
    fullName: r.donor.fullName,
    cccd: r.donor.cccd,
    dob: formatDate(r.donor.dob),
    age: ageFromDob(r.donor.dob),
    gender: GENDER_LABEL[r.donor.gender],
    blood: rowBlood(r),
    phone: r.donor.phone,
    address: r.donor.address ?? "",
    type: r.donationType.name,
    payment: PAYMENT_LABEL[r.payment],
    location: r.location ?? "",
    volumeMl: r.volumeMl,
    eligible: eligibleLabel(r.eligible),
    lab: labStatusLabel(r.lab),
    status: STATUS_LABEL[r.status],
  };
}

/* ---------- Tổng hợp ---------- */

export type Bucket = { key: string; label: string; value: number; tone?: "good" | "warning" | "critical" | "neutral" };

const BLOOD_ORDER = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "A", "B", "AB", "O", "Chưa xác định"];

export function aggregateReport(rows: ReportRow[], f: ReportFilters, types: { id: string; name: string }[]) {
  const donorIds = new Set(rows.map((r) => r.donorId));
  const volume = rows.reduce((s, r) => s + (r.volumeMl ?? 0), 0);
  const concluded = rows.filter((r) => r.eligible != null);
  const eligible = concluded.filter((r) => r.eligible).length;

  // Theo thời gian: theo ngày, hoặc theo tháng nếu khoảng dài hơn 62 ngày.
  const from = parseDateInput(f.from);
  const to = parseDateInput(f.to);
  const span = differenceInCalendarDays(to, from) + 1;
  const byMonth = span > 62;
  const timeline: Bucket[] = [];
  const idx = new Map<string, number>();
  if (byMonth) {
    let y = from.getUTCFullYear();
    let m = from.getUTCMonth();
    while (y < to.getUTCFullYear() || (y === to.getUTCFullYear() && m <= to.getUTCMonth())) {
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      idx.set(key, timeline.length);
      timeline.push({ key, label: `${String(m + 1).padStart(2, "0")}/${y}`, value: 0 });
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }
  } else {
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const key = toDateInput(d);
      idx.set(key, timeline.length);
      timeline.push({ key, label: formatDate(d).slice(0, 5), value: 0 });
    }
  }
  for (const r of rows) {
    const key = toDateInput(r.donatedAt).slice(0, byMonth ? 7 : 10);
    const i = idx.get(key);
    if (i != null) timeline[i].value++;
  }

  const count = <K extends string>(keyOf: (r: ReportRow) => K) => {
    const m = new Map<K, number>();
    for (const r of rows) m.set(keyOf(r), (m.get(keyOf(r)) ?? 0) + 1);
    return m;
  };

  const typeCount = count((r) => r.donationTypeId);
  const byType: Bucket[] = types
    .filter((t) => typeCount.has(t.id) || !f.type || f.type === t.id)
    .map((t) => ({ key: t.id, label: t.name, value: typeCount.get(t.id) ?? 0 }))
    .sort((a, b) => b.value - a.value);

  const payCount = count((r) => r.payment);
  const byPayment: Bucket[] = (["VOLUNTARY", "PAID"] as const).map((p) => ({
    key: p,
    label: PAYMENT_LABEL[p],
    value: payCount.get(p) ?? 0,
  }));

  const bloodCount = count(rowBlood);
  const byBlood: Bucket[] = BLOOD_ORDER.filter((k) => bloodCount.has(k) || (k.length <= 3 && /[+−]$/.test(k))).map(
    (k) => ({ key: k, label: k, value: bloodCount.get(k) ?? 0, tone: k === "Chưa xác định" ? "neutral" : undefined }),
  );

  const eligCount = count((r) => String(r.eligible));
  const byEligible: Bucket[] = [
    { key: "true", label: "Đủ điều kiện", value: eligCount.get("true") ?? 0, tone: "good" },
    { key: "false", label: "Không đủ điều kiện", value: eligCount.get("false") ?? 0, tone: "critical" },
    { key: "null", label: "Chưa kết luận", value: eligCount.get("null") ?? 0, tone: "neutral" },
  ];

  const labCount = count((r) => r.lab.status);
  const byLab: Bucket[] = [
    { key: "OK", label: "Bình thường", value: labCount.get("OK") ?? 0, tone: "good" },
    { key: "ABNORMAL", label: "Có chỉ số bất thường", value: labCount.get("ABNORMAL") ?? 0, tone: "warning" },
    { key: "POSITIVE", label: "Có dương tính", value: labCount.get("POSITIVE") ?? 0, tone: "critical" },
    {
      key: "PENDING",
      label: "Còn thiếu kết quả",
      value: (labCount.get("PENDING") ?? 0) + (labCount.get("NONE") ?? 0),
      tone: "neutral",
    },
  ];

  return {
    totals: {
      donations: rows.length,
      donors: donorIds.size,
      volume,
      eligibleRate: concluded.length ? eligible / concluded.length : null,
      concluded: concluded.length,
    },
    timeline,
    byMonth,
    byType,
    byPayment,
    byBlood,
    byEligible,
    byLab,
  };
}

/** Bảng "Theo ngày" và "Theo loại" cho file Excel. */
export function crossTabs(rows: ReportRow[], types: { id: string; name: string }[]) {
  const usedTypes = types.filter((t) => rows.some((r) => r.donationTypeId === t.id));
  const days = new Map<string, ReportRow[]>();
  for (const r of rows) {
    const k = toDateInput(r.donatedAt);
    days.set(k, [...(days.get(k) ?? []), r]);
  }
  const byDay = [...days.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, list]) => ({
      date: formatDate(parseDateInput(k)),
      perType: usedTypes.map((t) => list.filter((r) => r.donationTypeId === t.id).length),
      voluntary: list.filter((r) => r.payment === "VOLUNTARY").length,
      paid: list.filter((r) => r.payment === "PAID").length,
      total: list.length,
    }));
  const byType = usedTypes.map((t) => {
    const list = rows.filter((r) => r.donationTypeId === t.id);
    return {
      name: t.name,
      donations: list.length,
      donors: new Set(list.map((r) => r.donorId)).size,
      volume: list.reduce((s, r) => s + (r.volumeMl ?? 0), 0),
      voluntary: list.filter((r) => r.payment === "VOLUNTARY").length,
      paid: list.filter((r) => r.payment === "PAID").length,
    };
  });
  return { usedTypes, byDay, byType };
}

export function describeFilters(f: ReportFilters, types: { id: string; name: string }[]) {
  const parts = [`Từ ${formatDate(parseDateInput(f.from))} đến ${formatDate(parseDateInput(f.to))}`];
  parts.push(`Loại hiến: ${types.find((t) => t.id === f.type)?.name ?? "Tất cả"}`);
  parts.push(`Hình thức: ${f.payment ? PAYMENT_LABEL[f.payment] : "Tất cả"}`);
  parts.push(`Trạng thái: ${f.status ? STATUS_LABEL[f.status] : "Tất cả"}`);
  return parts.join(" · ");
}
