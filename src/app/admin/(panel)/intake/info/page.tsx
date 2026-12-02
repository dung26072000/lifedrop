import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { toDateInput, todayUtc } from "@/lib/dates";
import { requireStaff } from "@/lib/session";
import { saveInfo } from "../actions";
import { DonorBanner } from "../donor-banner";
import { InfoForm } from "../info-form";
import { Stepper } from "../stepper";

export const metadata = { title: "Nhập lượt hiến: Thông tin hiến" };

/** Bước 2 khi chưa có lượt hiến: lưu bước này sẽ tạo lượt hiến mới. */
export default async function NewInfoStep({ searchParams }: { searchParams: Promise<{ donorId?: string }> }) {
  await requireStaff();
  const { donorId } = await searchParams;
  const donor = donorId ? await db.donor.findUnique({ where: { id: donorId } }) : null;
  if (!donor) notFound();
  const types = await db.donationType.findMany({ where: { active: true }, orderBy: { name: "asc" } });

  return (
    <>
      <PageHeader title="Nhập lượt hiến" />
      <Stepper active="info" donationId={null} currentStep={1} />
      <DonorBanner donor={donor} />
      <InfoForm
        action={saveInfo.bind(null, null, donor.id)}
        types={types}
        initial={{ donationTypeId: types[0]?.id ?? "", donatedAt: toDateInput(todayUtc()), payment: "VOLUNTARY" }}
        backHref={`/admin/intake?cccd=${donor.cccd}`}
      />
    </>
  );
}
