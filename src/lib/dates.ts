import { addDays, differenceInCalendarDays, differenceInYears, format } from "date-fns";

/** Ngày dạng @db.Date được lưu ở UTC 00:00 — luôn đọc/ghi theo UTC để không lệch ngày. */
export function parseDateInput(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toDateInput(date: Date | null | undefined): string {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

export function todayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function formatDate(date: Date | null | undefined): string {
  if (!date) return "—";
  const [y, m, d] = toDateInput(date).split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(date: Date | null | undefined): string {
  if (!date) return "—";
  return format(date, "dd/MM/yyyy HH:mm");
}

export function calcNextEligibleDate(donatedAt: Date, intervalDays: number): Date {
  return addDays(donatedAt, intervalDays);
}

export function daysUntil(date: Date): number {
  return differenceInCalendarDays(date, todayUtc());
}

export function ageFromDob(dob: Date): number {
  return differenceInYears(todayUtc(), dob);
}

/** Giá trị cho <input type="datetime-local"> theo giờ máy chủ. */
export function toDateTimeInput(date: Date | null | undefined): string {
  if (!date) return "";
  return format(date, "yyyy-MM-dd'T'HH:mm");
}
