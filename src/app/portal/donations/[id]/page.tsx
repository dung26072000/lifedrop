import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader, buttonVariants } from "@/components/ui";
import { DOCTOR_NAMES, DonationDetail } from "@/components/donation-view";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { requireDonor } from "@/lib/session";

export const metadata = { title: "Kết quả lượt hiến" };

export default async function PortalDonationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const donor = await requireDonor();
  // Chỉ lượt hiến của chính người này và đã được công bố.
  const donation = await db.donation.findFirst({
    where: { id, donorId: donor.id, status: "PUBLISHED" },
    include: { donationType: true, labResults: true, questionnaire: true, ...DOCTOR_NAMES },
  });
  if (!donation) notFound();
  const catalog = await db.labTest.findMany();

  return (
    <>
      <Link href="/portal/donations" className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-3 -ml-3" })}>
        <ArrowLeft /> Lịch sử hiến máu
      </Link>
      <PageHeader
        title={`Kết quả lượt hiến ngày ${formatDate(donation.donatedAt)}`}
        description={`Công bố ngày ${formatDate(donation.publishedAt)}`}
      />
      <DonationDetail
        donation={donation}
        catalog={catalog}
        gender={donor.gender}
        questionnaire={donation.questionnaire ?? undefined}
      />
    </>
  );
}
