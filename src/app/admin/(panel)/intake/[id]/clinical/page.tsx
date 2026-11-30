import { PageHeader } from "@/components/ui";
import { saveClinical } from "../../actions";
import { getEditableDonation } from "../../data";
import { ClinicalForm } from "../../clinical-form";
import { DonorBanner } from "../../donor-banner";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Khám lâm sàng" };

const str = (v: unknown) => (v == null ? "" : String(v));

export default async function ClinicalStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation: d } = await getEditableDonation(id);
  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="clinical" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner donor={d.donor} />
      <ClinicalForm
        action={saveClinical.bind(null, d.id)}
        initial={{
          weightKg: str(d.weightKg),
          pulse: str(d.pulse),
          bpSystolic: str(d.bpSystolic),
          bpDiastolic: str(d.bpDiastolic),
          temperature: str(d.temperature),
          generalHealth: str(d.generalHealth),
        }}
        backHref={`/admin/intake/${d.id}/info`}
      />
    </>
  );
}
