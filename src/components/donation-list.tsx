import Link from "next/link";
import type { DonationLabResult, DonationType, Donation, Gender, LabTest } from "@prisma/client";
import { ChevronRight } from "lucide-react";
import { Badge, EmptyState } from "@/components/ui";
import { LabSummaryBadge } from "@/components/donation-view";
import { STATUS_LABEL } from "@/lib/labels";
import { labSummary, testsForDonation } from "@/lib/labs";
import { formatDate } from "@/lib/dates";

type Item = Donation & {
  donationType: DonationType;
  labResults: DonationLabResult[];
  donor?: { fullName: string; gender: Gender };
};

/** Danh sách lượt hiến dạng thẻ, dùng ở trang người hiến, hồ sơ người hiến và tổng quan admin. */
export function DonationList({
  donations,
  catalog,
  gender,
  hrefFor,
  showStatus,
}: {
  donations: Item[];
  catalog: LabTest[];
  /** Giới tính người hiến (khi danh sách thuộc một người); nếu không lấy từ donation.donor */
  gender?: Gender;
  hrefFor: (id: string) => string;
  showStatus?: boolean;
}) {
  if (donations.length === 0) return <EmptyState>Chưa có lượt hiến nào.</EmptyState>;
  return (
    <ul className="divide-y">
      {donations.map((d) => {
        const summary = labSummary(testsForDonation(catalog, d.labResults), d.labResults, gender ?? d.donor?.gender);
        return (
          <li key={d.id}>
            <Link
              href={hrefFor(d.id)}
              className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/50"
            >
              <div className="w-24 shrink-0 font-medium tabular-nums">{formatDate(d.donatedAt)}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {d.donor ? `${d.donor.fullName} · ` : ""}
                  {d.donationType.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {[d.location, d.volumeMl ? `${d.volumeMl} ml` : null].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <div className="hidden flex-wrap justify-end gap-2 sm:flex">
                {showStatus && (
                  <Badge variant={d.status === "PUBLISHED" ? "secondary" : "warning"}>{STATUS_LABEL[d.status]}</Badge>
                )}
                <LabSummaryBadge summary={summary} detailed={showStatus} />
              </div>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
