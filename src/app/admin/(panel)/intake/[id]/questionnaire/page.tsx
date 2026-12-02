import { Printer } from "lucide-react";
import { Alert, PageHeader, buttonVariants } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { flaggedAnswers, questionnaireFormValues, readQuestionnaire } from "@/lib/questionnaire";
import { saveQuestionnaire } from "../../actions";
import { getEditableDonation } from "../../data";
import { DonorBanner } from "../../donor-banner";
import { QuestionnaireForm } from "../../questionnaire-form";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Phiếu đăng ký" };

export default async function QuestionnaireStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation: d } = await getEditableDonation(id);
  const linked = await db.donorQuestionnaire.findUnique({ where: { donationId: d.id } });
  // Lượt hiến chưa có phiếu: dùng phiếu online đang chờ của người hiến (nếu có), lưu bước này sẽ gắn vào.
  const pending = linked
    ? null
    : await db.donorQuestionnaire.findFirst({
        where: { donorId: d.donorId, donationId: null },
        orderBy: { updatedAt: "desc" },
      });
  const q = linked ?? pending;
  const data = q ? readQuestionnaire(q) : null;
  const flagged = data ? flaggedAnswers(data) : [];

  return (
    <>
      <PageHeader
        title="Nhập lượt hiến"
        actions={
          <a
            href={`/admin/print/questionnaire?donationId=${d.id}`}
            target="_blank"
            rel="noopener"
            className={buttonVariants({ variant: "outline" })}
          >
            <Printer /> In phiếu
          </a>
        }
      />
      <Stepper active="questionnaire" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner donor={d.donor} />

      <div className="mb-4 grid gap-3">
        {q ? (
          <Alert variant="success">
            {q.source === "ONLINE"
              ? `Người hiến đã điền phiếu online lúc ${formatDateTime(q.updatedAt)}. Kiểm tra lại với người hiến; sửa nếu họ khai khác.`
              : `Phiếu giấy đã được nhập lúc ${formatDateTime(q.updatedAt)}.`}
          </Alert>
        ) : (
          <Alert>
            Người hiến chưa điền phiếu online. Gõ lại các câu trả lời từ phiếu giấy (bấm &quot;In phiếu&quot; nếu cần phiếu
            để người hiến điền).
          </Alert>
        )}
        {flagged.length > 0 && (
          <Alert variant="error">
            {flagged.length} câu trả lời cần bác sĩ chú ý (tô vàng bên dưới).
          </Alert>
        )}
      </div>

      <QuestionnaireForm
        action={saveQuestionnaire.bind(null, d.id)}
        gender={d.donor.gender}
        initial={questionnaireFormValues(data)}
        pendingId={pending?.id ?? null}
        backHref={`/admin/intake/${d.id}/info`}
      />
    </>
  );
}
