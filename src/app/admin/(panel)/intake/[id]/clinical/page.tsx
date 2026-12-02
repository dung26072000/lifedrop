import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { toDateTimeInput } from "@/lib/dates";
import { testsForDonation } from "@/lib/labs";
import { saveClinical } from "../../actions";
import { getEditableDonation } from "../../data";
import { ClinicalForm } from "../../clinical-form";
import { DonorBanner } from "../../donor-banner";
import type { LabRowInit } from "../../labs-form";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Khám lâm sàng" };

const str = (v: unknown) => (v == null ? "" : String(v));

export default async function ClinicalStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation: d } = await getEditableDonation(id);
  const [catalog, doctors] = await Promise.all([
    db.labTest.findMany(),
    // Bác sĩ đang làm việc, cộng người đã chọn ở lượt này (kể cả đã tắt)
    db.doctor.findMany({
      where: {
        OR: [
          { active: true },
          { id: { in: [d.examinerId, d.collectorId].filter((x): x is string => !!x) } },
        ],
      },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const preTests = testsForDonation(catalog, d.labResults).filter((t) => t.group === "PRE_DONATION");
  const labInitial: Record<string, LabRowInit> = {};
  for (const r of d.labResults) {
    labInitial[r.labTestId] = { num: str(r.numericValue), qual: r.qualitative ?? "", note: r.note ?? "" };
  }

  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="clinical" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner donor={d.donor} />
      <ClinicalForm
        action={saveClinical.bind(null, d.id)}
        preTests={preTests}
        labInitial={labInitial}
        doctors={doctors}
        gender={d.donor.gender}
        initial={{
          weightKg: str(d.weightKg),
          pulse: str(d.pulse),
          bpSystolic: str(d.bpSystolic),
          bpDiastolic: str(d.bpDiastolic),
          temperature: str(d.temperature),
          generalHealth: str(d.generalHealth),
          assessment: d.assessment ?? "",
          plannedVolumeMl: str(d.plannedVolumeMl),
          deferReason: str(d.deferReason),
          examinerId: d.examinerId ?? "",
          collectedAt: toDateTimeInput(d.collectedAt),
          collectedVolumeMl: str(d.collectedVolumeMl),
          collectionNote: str(d.collectionNote),
          collectorId: d.collectorId ?? "",
        }}
        backHref={`/admin/intake/${d.id}/questionnaire`}
      />
    </>
  );
}
