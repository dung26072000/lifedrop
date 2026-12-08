import { RareBloodBadge } from "@/components/rare-blood-badge";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ClipboardCheck, ClipboardX, Printer, Search, UserPlus } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  buttonVariants,
} from "@/components/ui";
import { db } from "@/lib/db";
import { ageFromDob, daysUntil, formatDate, formatDateTime } from "@/lib/dates";
import { GENDER_LABEL, bloodLabel } from "@/lib/labels";
import { getNextEligibleDate } from "@/lib/queries";
import { requireStaff } from "@/lib/session";
import { LAST_STEP, STEPS, resumeStep } from "./data";
import { QuickDonorForm } from "./quick-donor-form";
import { Stepper } from "./stepper";

export const metadata = { title: "Nhập lượt hiến" };

export default async function IntakeStart({
  searchParams,
}: {
  searchParams: Promise<{ cccd?: string; donorId?: string }>;
}) {
  await requireStaff();
  const sp = await searchParams;
  if (sp.donorId) redirect(`/admin/intake/info?donorId=${encodeURIComponent(sp.donorId)}`);

  const cccd = sp.cccd?.trim() ?? "";
  const validCccd = /^\d{12}$/.test(cccd);
  const donor = validCccd ? await db.donor.findUnique({ where: { cccd } }) : null;
  const nextDate = donor ? await getNextEligibleDate(donor.id, false) : null;
  const daysLeft = nextDate ? daysUntil(nextDate) : 0;
  const pendingForm = donor
    ? await db.donorQuestionnaire.findFirst({
        where: { donorId: donor.id, donationId: null },
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true, source: true },
      })
    : null;

  const inProgress = await db.donation.findMany({
    where: { status: "DRAFT", currentStep: { lt: LAST_STEP } },
    include: { donor: { select: { fullName: true, cccd: true } } },
    orderBy: { updatedAt: "desc" },
    take: 10,
  });

  return (
    <>
      <PageHeader
        title="Nhập lượt hiến"
        description="Nhập theo từng bước. Mỗi bước được lưu ngay, có thể dừng và nhập tiếp sau."
        actions={
          <a
            href="/admin/print/questionnaire"
            target="_blank"
            rel="noopener"
            className={buttonVariants({ variant: "outline" })}
          >
            <Printer /> In phiếu trắng
          </a>
        }
      />
      <Stepper active="donor" donationId={null} currentStep={1} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Bước 1: Tìm người hiến theo CCCD</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    name="cccd"
                    defaultValue={cccd}
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="Nhập 12 số CCCD"
                    className="h-12 pl-9 text-lg tracking-wider tabular-nums"
                    autoFocus
                    aria-label="Số CCCD"
                  />
                </div>
                <Button size="lg" className="h-12">
                  Tìm
                </Button>
              </form>
              {cccd && !validCccd && <p className="mt-2 text-sm text-destructive">CCCD phải gồm đúng 12 chữ số.</p>}
            </CardContent>
          </Card>

          {donor && (
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2">
                  {donor.fullName}
                  {donor.rareBlood && <RareBloodBadge note={donor.rareBloodNote} showNote />}
                </CardTitle>
                <CardDescription>
                  CCCD {donor.cccd} · {ageFromDob(donor.dob)} tuổi · {GENDER_LABEL[donor.gender]} · Nhóm máu{" "}
                  {bloodLabel(donor.bloodGroup, donor.rh)} · {donor.phone}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                {nextDate && daysLeft > 0 && (
                  <Alert variant="error">
                    Chưa đến ngày được hiến lại: {formatDate(nextDate)} (còn {daysLeft} ngày).
                  </Alert>
                )}
                {pendingForm ? (
                  <p className="flex items-center gap-2 text-sm text-success">
                    <ClipboardCheck className="size-4" />
                    Đã điền phiếu online lúc {formatDateTime(pendingForm.updatedAt)}
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <ClipboardX className="size-4" />
                    Chưa điền phiếu online: in phiếu để người hiến điền, rồi nhập lại ở bước Phiếu đăng ký.
                  </p>
                )}
                {donor.medicalHistory && (
                  <Alert>
                    <span className="font-medium">Tiền sử bệnh:</span> {donor.medicalHistory}
                  </Alert>
                )}
                <div className="flex flex-wrap gap-2">
                  <Link href={`/admin/intake/info?donorId=${donor.id}`} className={buttonVariants({ size: "lg" })}>
                    Chọn người này và tiếp tục <ArrowRight />
                  </Link>
                  <a
                    href={`/admin/print/questionnaire?donorId=${donor.id}`}
                    target="_blank"
                    rel="noopener"
                    className={buttonVariants({ variant: "outline", size: "lg" })}
                  >
                    <Printer /> In phiếu điền sẵn
                  </a>
                  <Link href={`/admin/donors/${donor.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
                    Xem hồ sơ
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          {validCccd && !donor && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="size-5 text-primary" /> Chưa có hồ sơ: tạo nhanh người hiến
                </CardTitle>
                <CardDescription>Tạo xong sẽ chuyển thẳng sang bước Thông tin hiến.</CardDescription>
              </CardHeader>
              <CardContent>
                <QuickDonorForm cccd={cccd} />
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="content-start">
          <CardHeader>
            <CardTitle>Đang nhập dở</CardTitle>
            <CardDescription>Bấm để nhập tiếp (vd. khi có kết quả xét nghiệm).</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {inProgress.length === 0 ? (
              <p className="px-5 pb-5 text-sm text-muted-foreground">Không có lượt nào.</p>
            ) : (
              <ul className="divide-y border-t">
                {inProgress.map((d) => {
                  const next = resumeStep(d.currentStep);
                  return (
                    <li key={d.id}>
                      <Link
                        href={`/admin/intake/${d.id}/${next}`}
                        className="flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-muted/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{d.donor.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(d.donatedAt)} · CCCD {d.donor.cccd}
                          </p>
                        </div>
                        <Badge variant="warning">{STEPS.find((s) => s.key === next)!.label}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
