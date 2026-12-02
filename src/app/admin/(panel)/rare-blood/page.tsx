import Link from "next/link";
import type { BloodGroup, Prisma, RhFactor } from "@prisma/client";
import { Search } from "lucide-react";
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { PAGE_SIZE, Pagination, pageFrom } from "@/components/pagination";
import { db } from "@/lib/db";
import { daysUntil, formatDate } from "@/lib/dates";
import { BLOOD_GROUPS, bloodLabel } from "@/lib/labels";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Nhóm máu hiếm" };

export default async function RareBloodPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; blood?: string; rh?: string; page?: string }>;
}) {
  await requireStaff();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const blood = BLOOD_GROUPS.includes(sp.blood as BloodGroup) ? (sp.blood as BloodGroup) : undefined;
  const rh = sp.rh === "POSITIVE" || sp.rh === "NEGATIVE" ? (sp.rh as RhFactor) : undefined;
  const page = pageFrom(sp.page);

  const where: Prisma.DonorWhereInput = {
    rareBlood: true,
    ...(blood ? { bloodGroup: blood } : {}),
    ...(rh ? { rh } : {}),
    ...(q
      ? {
          OR: [
            { cccd: { contains: q } },
            { phone: { contains: q } },
            { fullName: { contains: q, mode: "insensitive" } },
            { rareBloodNote: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, donors] = await Promise.all([
    db.donor.count({ where }),
    db.donor.findMany({
      where,
      orderBy: { fullName: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  // Lần hiến gần nhất và ngày được hiến lại (cách tính như trang Đến hạn hiến lại).
  const stats = await db.donation.groupBy({
    by: ["donorId"],
    where: { donorId: { in: donors.map((d) => d.id) } },
    _max: { donatedAt: true, nextEligibleDate: true },
  });
  const statOf = new Map(stats.map((s) => [s.donorId, s._max]));

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (blood) params.set("blood", blood);
    if (rh) params.set("rh", rh);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return `/admin/rare-blood${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Nhóm máu hiếm"
        description={`${total} người hiến được đánh dấu nhóm máu hiếm / đặc biệt. Đánh dấu bằng ô "Nhóm máu hiếm" trong hồ sơ người hiến.`}
      />
      <Card>
        <form className="flex flex-wrap gap-2 border-b p-4">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Tìm theo họ tên, CCCD, SĐT hoặc loại hiếm"
              className="pl-9"
            />
          </div>
          <Select name="blood" defaultValue={blood ?? ""} className="w-40" aria-label="Lọc nhóm máu">
            <option value="">Mọi nhóm máu</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                Nhóm {g}
              </option>
            ))}
          </Select>
          <Select name="rh" defaultValue={rh ?? ""} className="w-32" aria-label="Lọc Rh">
            <option value="">Mọi Rh</option>
            <option value="POSITIVE">Rh+</option>
            <option value="NEGATIVE">Rh−</option>
          </Select>
          <Button variant="secondary">Lọc</Button>
        </form>
        {donors.length === 0 ? (
          <EmptyState>
            {q || blood || rh
              ? "Không tìm thấy người hiến phù hợp."
              : "Chưa có người hiến nào được đánh dấu nhóm máu hiếm. Tích ô 'Nhóm máu hiếm' trong hồ sơ người hiến."}
          </EmptyState>
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Người hiến</TH>
                <TH>Nhóm máu</TH>
                <TH>Loại hiếm</TH>
                <TH>Điện thoại</TH>
                <TH>Lần hiến gần nhất</TH>
                <TH>Được hiến lại từ</TH>
              </tr>
            </THead>
            <TBody>
              {donors.map((d) => {
                const s = statOf.get(d.id);
                const next = s?.nextEligibleDate ?? null;
                const days = next ? daysUntil(next) : null;
                return (
                  <TR key={d.id}>
                    <TD>
                      <Link href={`/admin/donors/${d.id}`} className="font-medium hover:text-primary hover:underline">
                        {d.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground tabular-nums">{d.cccd}</p>
                    </TD>
                    <TD>
                      <Badge variant="outline">{bloodLabel(d.bloodGroup, d.rh)}</Badge>
                    </TD>
                    <TD className="max-w-64 font-medium text-primary">{d.rareBloodNote ?? "—"}</TD>
                    <TD className="tabular-nums">{d.phone}</TD>
                    <TD className="tabular-nums">{formatDate(s?.donatedAt ?? null)}</TD>
                    <TD>
                      {next == null ? (
                        <span className="text-muted-foreground">Chưa hiến</span>
                      ) : (
                        <>
                          <span className="mr-2 tabular-nums">{formatDate(next)}</span>
                          {days! <= 0 ? (
                            <Badge variant="success">Đã đến hạn</Badge>
                          ) : (
                            <Badge variant="warning">Còn {days} ngày</Badge>
                          )}
                        </>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
        <Pagination page={page} total={total} makeHref={href} />
      </Card>
    </>
  );
}
