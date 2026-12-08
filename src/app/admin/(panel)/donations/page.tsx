import Link from "next/link";
import type { DonationStatus, Prisma } from "@prisma/client";
import { ClipboardPlus } from "lucide-react";
import { Alert, Badge, Card, EmptyState, PageHeader, TBody, TD, TH, THead, TR, Table, buttonVariants } from "@/components/ui";
import { LabSummaryBadge } from "@/components/donation-view";
import { labSummary, testsForDonation } from "@/lib/labs";
import { PAGE_SIZE, Pagination, pageFrom } from "@/components/pagination";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/labels";
import { requireStaff } from "@/lib/session";
import { cn } from "@/lib/utils";
import { runAutoPublish } from "@/lib/auto-publish";
import { LAST_STEP } from "../intake/data";
import { BulkPublishBar, RowBox, SelectAllBox } from "./bulk-publish";

export const metadata = { title: "Lượt hiến" };

const TABS: { key: DonationStatus | "ALL"; label: string }[] = [
  { key: "DRAFT", label: "Chờ duyệt" },
  { key: "PUBLISHED", label: "Đã công bố" },
  { key: "ALL", label: "Tất cả" },
];

export default async function DonationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string; published?: string }>;
}) {
  const staff = await requireStaff();
  await runAutoPublish();
  const sp = await searchParams;
  const status = (TABS.find((t) => t.key === sp.status)?.key ?? "DRAFT") as DonationStatus | "ALL";
  const page = pageFrom(sp.page);
  // Duyệt hàng loạt: chỉ Quản trị, ở tab Chờ duyệt
  const bulk = staff.role === "ADMIN" && status === "DRAFT";
  const where: Prisma.DonationWhereInput = status === "ALL" ? {} : { status };

  const [total, draftCount, donations, catalog] = await Promise.all([
    db.donation.count({ where }),
    db.donation.count({ where: { status: "DRAFT" } }),
    db.donation.findMany({
      where,
      include: { donor: true, donationType: true, labResults: true },
      orderBy: [{ donatedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.labTest.findMany(),
  ]);

  return (
    <>
      <PageHeader
        title="Lượt hiến"
        actions={
          <Link href="/admin/intake" className={buttonVariants()}>
            <ClipboardPlus /> Nhập lượt hiến
          </Link>
        }
      />
      <div className="mb-4 flex gap-1 rounded-lg bg-muted p-1 sm:w-fit">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/donations?status=${t.key}`}
            className={cn(
              "flex-1 rounded-md px-4 py-1.5 text-center text-sm whitespace-nowrap",
              status === t.key ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.key === "DRAFT" && draftCount > 0 && <span className="ml-1.5 text-primary">({draftCount})</span>}
          </Link>
        ))}
      </div>
      {sp.published != null && (
        <Alert variant="success" className="mb-4">
          Đã duyệt và công bố {Number(sp.published) || 0} lượt hiến.
        </Alert>
      )}
      {bulk && donations.length > 0 && (
        <div className="mb-3">
          <BulkPublishBar />
        </div>
      )}
      <Card>
        {donations.length === 0 ? (
          <EmptyState>Không có lượt hiến nào.</EmptyState>
        ) : (
          <Table>
            <THead>
              <tr>
                {bulk && (
                  <TH className="w-10">
                    <SelectAllBox />
                  </TH>
                )}
                <TH>Ngày hiến</TH>
                <TH>Người hiến</TH>
                <TH>Loại hiến</TH>
                <TH>Xét nghiệm</TH>
                <TH>Kết luận</TH>
                <TH>Trạng thái</TH>
              </tr>
            </THead>
            <TBody>
              {donations.map((d) => (
                <TR key={d.id}>
                  {bulk && (
                    <TD>
                      <RowBox id={d.id} disabled={d.currentStep < LAST_STEP} />
                    </TD>
                  )}
                  <TD className="tabular-nums">
                    <Link href={`/admin/donations/${d.id}`} className="font-medium hover:text-primary hover:underline">
                      {formatDate(d.donatedAt)}
                    </Link>
                  </TD>
                  <TD>
                    <p className="font-medium">{d.donor.fullName}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{d.donor.cccd}</p>
                  </TD>
                  <TD>{d.donationType.name}</TD>
                  <TD>
                    <LabSummaryBadge
                      summary={labSummary(testsForDonation(catalog, d.labResults), d.labResults, d.donor.gender)}
                      detailed
                    />
                  </TD>
                  <TD>
                    {d.eligible == null ? (
                      <Badge variant="secondary">Chưa kết luận</Badge>
                    ) : (
                      <Badge variant={d.eligible ? "success" : "destructive"}>
                        {d.eligible ? "Đủ điều kiện" : "Không đủ"}
                      </Badge>
                    )}
                  </TD>
                  <TD>
                    <Badge variant={d.status === "PUBLISHED" ? "secondary" : "warning"}>{STATUS_LABEL[d.status]}</Badge>
                    {d.autoPublished && (
                      <Badge variant="secondary" className="ml-1">
                        Tự động
                      </Badge>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
        <Pagination
          page={page}
          total={total}
          makeHref={(p) => `/admin/donations?status=${status}${p > 1 ? `&page=${p}` : ""}`}
        />
      </Card>
    </>
  );
}
