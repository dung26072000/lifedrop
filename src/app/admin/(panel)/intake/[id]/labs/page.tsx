import { Badge, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { labSummary, testsForDonation } from "@/lib/labs";
import { saveLabs } from "../../actions";
import { getEditableDonation } from "../../data";
import { DonorBanner } from "../../donor-banner";
import { LabsForm, type LabRowInit } from "../../labs-form";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Xét nghiệm" };

export default async function LabsStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { staff, donation: d } = await getEditableDonation(id);
  const [catalog, doctors] = await Promise.all([
    db.labTest.findMany(),
    db.doctor.findMany({
      where: { OR: [{ active: true }, ...(d.resultCopierId ? [{ id: d.resultCopierId }] : [])] },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const tests = testsForDonation(catalog, d.labResults);
  const summary = labSummary(tests, d.labResults, d.donor.gender);

  const initial: Record<string, LabRowInit> = {};
  for (const r of d.labResults) {
    initial[r.labTestId] = { num: r.numericValue == null ? "" : String(r.numericValue), qual: r.qualitative ?? "", note: r.note ?? "", mi: r.methodImmuno ? "on" : "", nat: r.methodNat ? "on" : "" };
  }

  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="labs" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner
        donor={d.donor}
        extra={
          <Badge variant={summary.missing ? "warning" : "success"}>
            Đã có kết quả {summary.total - summary.missing}/{summary.total}
          </Badge>
        }
      />
      <LabsForm
        action={saveLabs.bind(null, d.id)}
        tests={tests.filter((t) => t.group !== "PRE_DONATION")}
        initial={initial}
        blood={{ confirmedBloodGroup: d.confirmedBloodGroup ?? d.donor.bloodGroup ?? "", confirmedRh: d.confirmedRh ?? d.donor.rh ?? "" }}
        gender={d.donor.gender}
        doctors={doctors}
        resultCopierId={d.resultCopierId ?? ""}
        enteredBy={staff.name}
        backHref={`/admin/intake/${d.id}/clinical`}
      />
    </>
  );
}
