import Link from "next/link";
import { Alert, Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { LabResultsTable } from "@/components/donation-view";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/dates";
import { PAYMENT_LABEL, bloodLabel } from "@/lib/labels";
import { labSummary, testsForDonation } from "@/lib/labs";
import { ANSWER_LABEL, flaggedAnswers, readQuestionnaire } from "@/lib/questionnaire";
import { saveConclusion } from "../../actions";
import { getEditableDonation } from "../../data";
import { ConclusionForm } from "../../conclusion-form";
import { DonorBanner } from "../../donor-banner";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Kết luận" };

const v = (x: number | null, u: string) => (x == null ? "—" : `${x} ${u}`);

export default async function ConclusionStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation: d } = await getEditableDonation(id);
  const catalog = await db.labTest.findMany();
  const tests = testsForDonation(catalog, d.labResults);
  const summary = labSummary(tests, d.labResults, d.donor.gender);
  const form = await db.donorQuestionnaire.findUnique({ where: { donationId: d.id } });
  const doctors = await db.doctor.findMany({
    where: { OR: [{ active: true }, ...(d.doctorId ? [{ id: d.doctorId }] : [])] },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  const [examiner, collector] = await Promise.all(
    [d.examinerId, d.collectorId].map((id) =>
      id ? db.doctor.findUnique({ where: { id }, select: { name: true } }).then((x) => x?.name ?? null) : null,
    ),
  );
  const flagged = form ? flaggedAnswers(readQuestionnaire(form)) : [];

  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="conclusion" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner donor={d.donor} />

      <div className="mb-6 grid gap-4">
        {d.assessment === "DEFER" && (
          <Alert variant="error">
            Nhận định khi khám: <span className="font-semibold">Ngừng hiến máu</span>
            {d.deferReason ? ` – ${d.deferReason}` : ""}.
          </Alert>
        )}
        {!form && (
          <Alert>
            Chưa có phiếu đăng ký hiến máu.{" "}
            <Link href={`/admin/intake/${d.id}/questionnaire`} className="font-medium text-primary underline">
              Nhập phiếu đăng ký
            </Link>
            .
          </Alert>
        )}
        {flagged.length > 0 && (
          <Alert variant="error">
            <p className="font-medium">Phiếu đăng ký: {flagged.length} câu cần chú ý</p>
            <ul className="mt-1.5 grid gap-1">
              {flagged.map((f) => (
                <li key={f.key}>
                  {f.label}. {f.text} <span className="font-semibold">({ANSWER_LABEL[f.answer]})</span>
                  {f.detail ? ` – ${f.detail}` : ""}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        {summary.positive > 0 && (
          <Alert variant="error">Có {summary.positive} xét nghiệm DƯƠNG TÍNH. Kiểm tra kỹ trước khi kết luận.</Alert>
        )}
        {summary.abnormal > 0 && (
          <Alert variant="error">Có {summary.abnormal} chỉ số nằm ngoài khoảng tham chiếu.</Alert>
        )}
        {summary.missing > 0 && (
          <Alert>
            Còn {summary.missing}/{summary.total} xét nghiệm chưa có kết quả. Có thể kết luận bây giờ hoặc{" "}
            <Link href={`/admin/intake/${d.id}/labs`} className="font-medium text-primary underline">
              quay lại nhập xét nghiệm
            </Link>
            .
          </Alert>
        )}
      </div>

      <div className="mb-6 grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Tóm tắt</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-1.5 text-sm">
            <p>
              <span className="text-muted-foreground">Hiến:</span> {d.donationType.name}, {formatDate(d.donatedAt)}
              {d.volumeMl ? `, ${d.volumeMl} ml` : ""}
              {` (${PAYMENT_LABEL[d.payment].toLowerCase()})`}
            </p>
            <p>
              <span className="text-muted-foreground">Cân nặng:</span> {v(d.weightKg, "kg")}
            </p>
            <p>
              <span className="text-muted-foreground">Huyết áp:</span>{" "}
              {d.bpSystolic && d.bpDiastolic ? `${d.bpSystolic}/${d.bpDiastolic} mmHg` : "—"}
            </p>
            <p>
              <span className="text-muted-foreground">Mạch:</span> {v(d.pulse, "lần/phút")} ·{" "}
              <span className="text-muted-foreground">Nhiệt độ:</span> {v(d.temperature, "°C")}
            </p>
            <p>
              <span className="text-muted-foreground">Nhận định:</span>{" "}
              {d.assessment === "PROCEED"
                ? `Dự kiến hiến${d.plannedVolumeMl ? ` ${d.plannedVolumeMl} ml` : ""}`
                : d.assessment === "DEFER"
                  ? `Ngừng hiến máu${d.deferReason ? ` (${d.deferReason})` : ""}`
                  : "—"}
            </p>
            <p>
              <span className="text-muted-foreground">Người khám:</span> {examiner ?? "—"}
            </p>
            <p>
              <span className="text-muted-foreground">Lấy máu:</span>{" "}
              {d.collectedAt || d.collectedVolumeMl
                ? [d.collectedAt ? formatDateTime(d.collectedAt) : null, d.collectedVolumeMl ? `${d.collectedVolumeMl} ml` : null]
                    .filter(Boolean)
                    .join(", ")
                : "—"}
              {collector ? ` · ${collector}` : ""}
            </p>
            {d.generalHealth && (
              <p>
                <span className="text-muted-foreground">Tình trạng:</span> {d.generalHealth}
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Xét nghiệm</CardTitle>
          </CardHeader>
          <CardContent>
            <LabResultsTable
              tests={tests}
              results={d.labResults}
              gender={d.donor.gender}
              bloodGroup={d.confirmedBloodGroup ? bloodLabel(d.confirmedBloodGroup, d.confirmedRh) : null}
            />
          </CardContent>
        </Card>
      </div>

      <ConclusionForm
        action={saveConclusion.bind(null, d.id)}
        initial={{
          eligible: d.eligible == null ? "" : String(d.eligible),
          conclusion: d.conclusion ?? "",
          doctorNote: d.doctorNote ?? "",
          doctorId: d.doctorId ?? "",
        }}
        doctors={doctors}
        backHref={`/admin/intake/${d.id}/labs`}
      />
    </>
  );
}
