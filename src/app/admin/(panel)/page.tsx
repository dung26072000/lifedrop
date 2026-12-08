import Link from "next/link";
import { CalendarCheck, ClipboardList, ClipboardPlus, HeartHandshake, Users } from "lucide-react";
import { Alert, Card, CardContent, CardHeader, CardTitle, buttonVariants } from "@/components/ui";
import { DonationList } from "@/components/donation-list";
import { db } from "@/lib/db";
import { getDueDonors } from "@/lib/queries";
import { requireStaff } from "@/lib/session";
import { runAutoPublish } from "@/lib/auto-publish";

export const metadata = { title: "Tổng quan" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  await runAutoPublish();
  const sp = await searchParams;
  const [donorCount, donationCount, draftCount, due, drafts, catalog] = await Promise.all([
    db.donor.count(),
    db.donation.count(),
    db.donation.count({ where: { status: "DRAFT" } }),
    getDueDonors(0),
    db.donation.findMany({
      where: { status: "DRAFT" },
      include: { donationType: true, labResults: true, donor: { select: { fullName: true, gender: true } } },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    db.labTest.findMany(),
  ]);

  const stats = [
    { label: "Người hiến", value: donorCount, icon: Users, href: "/admin/donors" },
    { label: "Lượt hiến", value: donationCount, icon: HeartHandshake, href: "/admin/donations?status=ALL" },
    { label: "Chờ duyệt", value: draftCount, icon: ClipboardList, href: "/admin/donations?status=DRAFT" },
    { label: "Đến hạn hiến lại", value: due.length, icon: CalendarCheck, href: "/admin/due" },
  ];

  return (
    <>
      {sp.denied && (
        <Alert variant="error" className="mb-4">
          Bạn không có quyền truy cập trang đó.
        </Alert>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Xin chào, {staff.name}</h1>
        <Link href="/admin/intake" className={buttonVariants({ size: "lg", className: "h-12 px-6 text-base" })}>
          <ClipboardPlus className="!size-5" /> Nhập lượt hiến
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="p-5 transition-colors hover:border-primary/40">
              <s.icon className="mb-3 size-5 text-primary" />
              <p className="text-3xl font-semibold tabular-nums">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </Card>
          </Link>
        ))}
      </div>
      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Lượt hiến chờ duyệt (cập nhật gần nhất)</CardTitle>
          <Link href="/admin/donations?status=DRAFT" className={buttonVariants({ variant: "link", size: "sm" })}>
            Xem tất cả
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <DonationList donations={drafts} catalog={catalog} hrefFor={(id) => `/admin/donations/${id}`} showStatus />
        </CardContent>
      </Card>
    </>
  );
}
