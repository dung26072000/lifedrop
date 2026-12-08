import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Pencil, Printer, Send, Trash2, Undo2 } from "lucide-react";
import { Alert, Badge, PageHeader, buttonVariants } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-button";
import { DOCTOR_NAMES, DonationDetail } from "@/components/donation-view";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/dates";
import { STATUS_LABEL } from "@/lib/labels";
import { labSummary, testsForDonation } from "@/lib/labs";
import { LAST_STEP, STEPS, resumeStep } from "../../intake/data";
import { canEditDonation } from "@/lib/permissions";
import { requireStaff } from "@/lib/session";
import { autoPublishAt, autoPublishCheck, runAutoPublish } from "@/lib/auto-publish";
import { deleteDonation, publishDonation, unpublishDonation } from "../actions";

export const metadata = { title: "Lượt hiến" };

const FLASH: Record<string, string> = {
  completed: "Đã nhập xong lượt hiến. Kết quả đang chờ quản trị viên duyệt.",
  saved: "Đã lưu. Có thể nhập tiếp bất cứ lúc nào.",
  published: "Đã công bố kết quả. Người hiến có thể xem ngay.",
  unpublished: "Đã thu hồi công bố. Người hiến không còn thấy lượt hiến này.",
};

export default async function DonationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const staff = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  await runAutoPublish();
  const d = await db.donation.findUnique({
    where: { id },
    include: {
      donor: true,
      donationType: true,
      labResults: true,
      questionnaire: true,
      ...DOCTOR_NAMES,
      createdBy: { select: { name: true } },
      updatedBy: { select: { name: true } },
      publishedBy: { select: { name: true } },
    },
  });
  if (!d) notFound();
  const catalog = await db.labTest.findMany();
  const summary = labSummary(testsForDonation(catalog, d.labResults), d.labResults, d.donor.gender);
  const unfinished = d.currentStep < LAST_STEP;
  const resume = resumeStep(d.currentStep);
  const publishMsg = [
    "Công bố kết quả này cho người hiến?",
    summary.missing ? `Lưu ý: còn ${summary.missing}/${summary.total} xét nghiệm chưa có kết quả.` : "",
    d.eligible == null ? "Lưu ý: chưa có kết luận của bác sĩ." : "",
  ].filter(Boolean).join("\n");
  const flash = Object.keys(FLASH).find((k) => sp[k]);
  const isAdmin = staff.role === "ADMIN";
  const auto = d.status === "DRAFT" ? autoPublishCheck(d, catalog) : null;
  const autoAt = autoPublishAt(d.concludedAt);

  return (
    <>
      <Link href={`/admin/donors/${d.donorId}`} className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-3 -ml-3" })}>
        <ArrowLeft /> {d.donor.fullName}
      </Link>
      {flash && <Alert variant="success" className="mb-4">{FLASH[flash]}</Alert>}
      <PageHeader
        title={`Lượt hiến ngày ${formatDate(d.donatedAt)}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={d.status === "PUBLISHED" ? "success" : "warning"}>{STATUS_LABEL[d.status]}</Badge>
            {d.autoPublished && <Badge variant="secondary">Duyệt tự động</Badge>}
            <span>
              {d.donor.fullName} · CCCD {d.donor.cccd}
            </span>
          </span>
        }
        actions={
          <>
            {canEditDonation(staff, d) && unfinished && (
              <Link href={`/admin/intake/${d.id}/${resume}`} className={buttonVariants()}>
                Nhập tiếp: {STEPS.find((s) => s.key === resume)!.label} <ArrowRight />
              </Link>
            )}
            <a
              href={`/admin/print/questionnaire?donationId=${d.id}`}
              target="_blank"
              rel="noopener"
              className={buttonVariants({ variant: "outline" })}
            >
              <Printer /> In phiếu
            </a>
            {canEditDonation(staff, d) && (
              <Link href={`/admin/intake/${d.id}/info`} className={buttonVariants({ variant: "outline" })}>
                <Pencil /> Sửa
              </Link>
            )}
            {isAdmin && d.status === "DRAFT" && (
              <form action={publishDonation.bind(null, d.id)}>
                <ConfirmSubmit variant={unfinished ? "outline" : "default"} message={publishMsg} pendingText="Đang công bố…">
                  <Send /> Duyệt và công bố
                </ConfirmSubmit>
              </form>
            )}
            {isAdmin && d.status === "PUBLISHED" && (
              <form action={unpublishDonation.bind(null, d.id)}>
                <ConfirmSubmit variant="outline" message="Thu hồi công bố? Người hiến sẽ không còn thấy kết quả này." pendingText="Đang thu hồi…">
                  <Undo2 /> Thu hồi công bố
                </ConfirmSubmit>
              </form>
            )}
            {isAdmin && (
              <form action={deleteDonation.bind(null, d.id)}>
                <ConfirmSubmit variant="ghost" className="text-destructive" message="Xoá vĩnh viễn lượt hiến này?" pendingText="Đang xoá…">
                  <Trash2 /> Xoá
                </ConfirmSubmit>
              </form>
            )}
          </>
        }
      />
      {!isAdmin && d.status === "DRAFT" && (
        <Alert className="mb-6">Kết quả đang chờ quản trị viên duyệt. Người hiến chưa nhìn thấy lượt hiến này.</Alert>
      )}
      {auto && !unfinished && (
        <Alert variant={auto.ok ? "success" : "info"} className="mb-6" data-auto-publish>
          {auto.ok && autoAt
            ? `Đủ điều kiện tự động duyệt: sẽ tự công bố lúc ${formatDateTime(autoAt)} nếu chưa ai duyệt.`
            : `Không tự động duyệt được: ${auto.reasons.join("; ")}. Cần quản trị viên duyệt tay.`}
        </Alert>
      )}
      <DonationDetail donation={d} catalog={catalog} gender={d.donor.gender} questionnaire={d.questionnaire} />
      <p className="mt-6 text-xs text-muted-foreground">
        Nhập bởi {d.createdBy?.name ?? "—"} lúc {formatDateTime(d.createdAt)}
        {d.updatedBy && ` · Sửa lần cuối bởi ${d.updatedBy.name} lúc ${formatDateTime(d.updatedAt)}`}
        {d.publishedBy && ` · Công bố bởi ${d.publishedBy.name} lúc ${formatDateTime(d.publishedAt)}`}
        {d.autoPublished && d.publishedAt && ` · Duyệt tự động lúc ${formatDateTime(d.publishedAt)}`}
      </p>
    </>
  );
}
