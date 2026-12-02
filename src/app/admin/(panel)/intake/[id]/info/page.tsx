import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/dates";
import { saveInfo } from "../../actions";
import { getEditableDonation } from "../../data";
import { DonorBanner } from "../../donor-banner";
import { InfoForm } from "../../info-form";
import { Stepper } from "../../stepper";

export const metadata = { title: "Nhập lượt hiến: Thông tin hiến" };

export default async function InfoStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation: d } = await getEditableDonation(id);
  const types = await db.donationType.findMany({
    where: { OR: [{ active: true }, { id: d.donationTypeId }] },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="info" donationId={d.id} currentStep={d.currentStep} />
      <DonorBanner donor={d.donor} />
      <InfoForm
        action={saveInfo.bind(null, d.id, d.donorId)}
        types={types}
        initial={{
          donationTypeId: d.donationTypeId,
          donatedAt: toDateInput(d.donatedAt),
          location: d.location ?? "",
          volumeMl: d.volumeMl?.toString() ?? "",
          payment: d.payment,
        }}
        backHref={`/admin/donations/${d.id}`}
      />
    </>
  );
}
