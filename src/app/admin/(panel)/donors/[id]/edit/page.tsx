import { notFound } from "next/navigation";
import { Card, CardContent, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/dates";
import { requireStaff } from "@/lib/session";
import { updateDonor } from "../../actions";
import { DonorForm } from "../../donor-form";

export const metadata = { title: "Sửa hồ sơ người hiến" };

export default async function EditDonorPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const donor = await db.donor.findUnique({ where: { id } });
  if (!donor) notFound();

  const initial: Record<string, string> = {
    fullName: donor.fullName,
    cccd: donor.cccd,
    cccdIssuedPlace: donor.cccdIssuedPlace ?? "",
    dob: toDateInput(donor.dob),
    gender: donor.gender,
    bloodGroup: donor.bloodGroup ?? "",
    rh: donor.rh ?? "",
    phone: donor.phone,
    email: donor.email ?? "",
    address: donor.address ?? "",
    contactAddress: donor.contactAddress ?? "",
    landline: donor.landline ?? "",
    certificateNo: donor.certificateNo ?? "",
    occupation: donor.occupation ?? "",
    workplace: donor.workplace ?? "",
    medicalHistory: donor.medicalHistory ?? "",
    rareBlood: donor.rareBlood ? "on" : "",
    rareBloodNote: donor.rareBloodNote ?? "",
  };

  return (
    <>
      <PageHeader title={`Sửa hồ sơ: ${donor.fullName}`} />
      <Card className="max-w-3xl">
        <CardContent className="pt-5">
          <DonorForm
            action={updateDonor.bind(null, donor.id)}
            initial={initial}
            submitLabel="Lưu thay đổi"
            cancelHref={`/admin/donors/${donor.id}`}
          />
        </CardContent>
      </Card>
    </>
  );
}
