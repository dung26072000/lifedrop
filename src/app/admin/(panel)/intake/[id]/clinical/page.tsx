import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { testsForDonation } from "@/lib/labs";
import { saveClinical } from "../../actions";
import { getEditableDonation } from "../../data";
import { decisionOf } from "@/lib/labels";
import { ClinicalForm } from "../../clinical-form";
import { DonorBanner } from "../../donor-banner";
import type { LabRowInit } from "../../labs-form";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Khám lâm sàng" };

const str = (v: unknown) => (v == null ? "" : String(v));

export default async function ClinicalStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation: d } = await getEditableDonation(id);
  const chosen = [d.examinerId, d.collectorId, d.hbTesterId, d.hbvTesterId].filter((x): x is string => !!x);
  const [catalog, doctors] = await Promise.all([
    db.labTest.findMany(),
    // Bác sĩ đang làm việc, cộng người đã chọn ở lượt này (kể cả đã tắt)
    db.doctor.findMany({
      where: { OR: [{ active: true }, { id: { in: chosen } }] },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  const preTests = testsForDonation(catalog, d.labResults).filter((t) => t.group === "PRE_DONATION");
  const labInitial: Record<string, LabRowInit> = {};
  for (const r of d.labResults) {
    labInitial[r.labTestId] = { num: str(r.numericValue), qual: r.qualitative ?? "", note: r.note ?? "", mi: r.methodImmuno ? "on" : "", nat: r.methodNat ? "on" : "" };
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
        collectedDate={formatDate(d.donatedAt)}
        initial={{
          weightKg: str(d.weightKg),
          pulse: str(d.pulse),
          bpSystolic: str(d.bpSystolic),
          bpDiastolic: str(d.bpDiastolic),
          temperature: str(d.temperature),
          generalHealth: str(d.generalHealth),
          decision: decisionOf(d),
          deferReason: str(d.deferReason),
          examinerId: d.examinerId ?? "",
          hbTesterId: d.hbTesterId ?? "",
          hbvTesterId: d.hbvTesterId ?? "",
          volumeMl: str(d.volumeMl),
          reaction: str(d.reaction),
          collectorId: d.collectorId ?? "",
        }}
        backHref={`/admin/intake/${d.id}/questionnaire`}
      />
    </>
  );
}
