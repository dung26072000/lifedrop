import Link from "next/link";
import { Alert, Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { LabResultsTable } from "@/components/donation-view";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { bloodLabel } from "@/lib/labels";
import { labSummary, testsForDonation } from "@/lib/labs";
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

  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="conclusion" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner donor={d.donor} />

      <div className="mb-6 grid gap-4">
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
        }}
        backHref={`/admin/intake/${d.id}/labs`}
      />
    </>
  );
}
