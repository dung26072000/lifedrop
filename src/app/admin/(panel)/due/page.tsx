import { RareBloodBadge } from "@/components/rare-blood-badge";
import Link from "next/link";
import { Badge, Card, EmptyState, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { daysUntil, formatDate } from "@/lib/dates";
import { bloodLabel } from "@/lib/labels";
import { getDueDonors } from "@/lib/queries";
import { requireStaff } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Đến hạn hiến lại" };

const RANGES = [
  { days: 0, label: "Đã đến hạn" },
  { days: 7, label: "Trong 7 ngày tới" },
  { days: 30, label: "Trong 30 ngày tới" },
];

export default async function DuePage({ searchParams }: { searchParams: Promise<{ within?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const within = RANGES.find((r) => String(r.days) === sp.within)?.days ?? 0;
  const rows = await getDueDonors(within);

  return (
    <>
      <PageHeader
        title="Đến hạn hiến lại"
        description="Danh sách người hiến đã qua (hoặc sắp tới) ngày được hiến lại. Chức năng gửi tin nhắn Zalo sẽ được bổ sung sau."
      />
      <div className="mb-4 flex flex-wrap gap-1 rounded-lg bg-muted p-1 sm:w-fit">
        {RANGES.map((r) => (
          <Link
            key={r.days}
            href={`/admin/due?within=${r.days}`}
            className={cn(
              "min-w-fit flex-1 rounded-md px-4 py-1.5 text-center text-sm whitespace-nowrap",
              within === r.days ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {r.label}
          </Link>
        ))}
      </div>
      <Card>
        {rows.length === 0 ? (
          <EmptyState>Không có người hiến nào.</EmptyState>
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Người hiến</TH>
                <TH>Nhóm máu</TH>
                <TH>Điện thoại</TH>
                <TH>Lần hiến gần nhất</TH>
                <TH>Được hiến lại từ</TH>
              </tr>
            </THead>
            <TBody>
              {rows.map(({ donor, nextEligibleDate, lastDonatedAt }) => {
                const days = daysUntil(nextEligibleDate);
                return (
                  <TR key={donor.id}>
                    <TD>
                      <Link href={`/admin/donors/${donor.id}`} className="font-medium hover:text-primary hover:underline">
                        {donor.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground tabular-nums">{donor.cccd}</p>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap items-center gap-2">
                        {bloodLabel(donor.bloodGroup, donor.rh)}
                        {donor.rareBlood && <RareBloodBadge note={donor.rareBloodNote} />}
                      </div>
                    </TD>
                    <TD className="tabular-nums">{donor.phone}</TD>
                    <TD className="tabular-nums">{formatDate(lastDonatedAt)}</TD>
                    <TD>
                      <span className="mr-2 tabular-nums">{formatDate(nextEligibleDate)}</span>
                      {days <= 0 ? (
                        <Badge variant="success">Đã đến hạn</Badge>
                      ) : (
                        <Badge variant="warning">Còn {days} ngày</Badge>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  );
}
