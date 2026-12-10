import Link from "next/link";
import { ClipboardCheck, ClipboardList, Droplet, HeartHandshake } from "lucide-react";
import { Alert, Card, CardContent, CardHeader, CardTitle, PageHeader, buttonVariants } from "@/components/ui";
import { NextDonationCard } from "@/components/donation-view";
import { DonationList } from "@/components/donation-list";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { bloodLabel } from "@/lib/labels";
import { getNextEligibleDate } from "@/lib/queries";
import { requireDonor } from "@/lib/session";

export const metadata = { title: "Tổng quan" };

export default async function PortalHome({
  searchParams,
}: {
  searchParams: Promise<{ questionnaire?: string }>;
}) {
  const donor = await requireDonor();
  const sp = await searchParams;
  const [nextDate, count, recent, catalog, pendingForm] = await Promise.all([
    getNextEligibleDate(donor.id, true),
    db.donation.count({ where: { donorId: donor.id, status: "PUBLISHED" } }),
    db.donation.findMany({
      where: { donorId: donor.id, status: "PUBLISHED" },
      include: { donationType: true, labResults: true },
      orderBy: { donatedAt: "desc" },
      take: 3,
    }),
    db.labTest.findMany(),
    db.donorQuestionnaire.findFirst({
      where: { donorId: donor.id, donationId: null },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    }),
  ]);

  return (
    <>
      <PageHeader title={`Xin chào, ${donor.fullName}`} description="Cảm ơn bạn đã chia sẻ giọt máu yêu thương." />
      {sp.questionnaire === "sent" && pendingForm && (
        <Alert variant="success" className="mb-5" data-questionnaire-sent>
          Đã gửi phiếu đăng ký hiến máu lúc {formatDateTime(pendingForm.updatedAt)}. Bạn có thể sửa phiếu ở mục{" "}
          <Link href="/portal/questionnaire" className="font-medium underline">
            Phiếu đăng ký hiến máu
          </Link>{" "}
          cho tới khi nhân viên tiếp nhận lúc bạn đến hiến máu.
        </Alert>
      )}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="md:col-span-2">
          <NextDonationCard date={nextDate} />
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-1">
          <Card className="flex items-center gap-3 p-5">
            <Droplet className="size-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Nhóm máu</p>
              <p className="text-lg font-semibold">{bloodLabel(donor.bloodGroup, donor.rh)}</p>
            </div>
          </Card>
          <Card className="flex items-center gap-3 p-5">
            <HeartHandshake className="size-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Số lần hiến</p>
              <p className="text-lg font-semibold tabular-nums">{count}</p>
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-6 flex flex-wrap items-center gap-4 p-5">
        {pendingForm ? (
          <ClipboardCheck className="size-6 shrink-0 text-success" />
        ) : (
          <ClipboardList className="size-6 shrink-0 text-primary" />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {pendingForm ? "Đã điền phiếu đăng ký hiến máu" : "Sắp đi hiến máu? Điền phiếu đăng ký trước"}
          </p>
          <p className="text-sm text-muted-foreground">
            {pendingForm
              ? `Điền lúc ${formatDateTime(pendingForm.updatedAt)}. Nhân viên sẽ mở phiếu này khi bạn đến hiến.`
              : "Trả lời các câu hỏi sức khoẻ trên web, đến nơi không cần viết tay lại."}
          </p>
        </div>
        <Link
          href="/portal/questionnaire"
          className={buttonVariants({ variant: pendingForm ? "outline" : "default" })}
        >
          {pendingForm ? "Xem / sửa phiếu" : "Điền phiếu"}
        </Link>
      </Card>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Lượt hiến gần đây</CardTitle>
          {count > 3 && (
            <Link href="/portal/donations" className={buttonVariants({ variant: "link", size: "sm" })}>
              Xem tất cả
            </Link>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <DonationList
            donations={recent}
            catalog={catalog}
            gender={donor.gender}
            hrefFor={(id) => `/portal/donations/${id}`}
          />
        </CardContent>
      </Card>
    </>
  );
}
