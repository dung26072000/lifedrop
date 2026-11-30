import { Card, PageHeader } from "@/components/ui";
import { DonationList } from "@/components/donation-list";
import { db } from "@/lib/db";
import { requireDonor } from "@/lib/session";

export const metadata = { title: "Lịch sử hiến máu" };

export default async function PortalDonations() {
  const donor = await requireDonor();
  const [donations, catalog] = await Promise.all([
    db.donation.findMany({
      where: { donorId: donor.id, status: "PUBLISHED" },
      include: { donationType: true, labResults: true },
      orderBy: { donatedAt: "desc" },
    }),
    db.labTest.findMany(),
  ]);
  return (
    <>
      <PageHeader title="Lịch sử hiến máu" description="Các lượt hiến đã có kết quả được cơ sở y tế công bố." />
      <Card>
        <DonationList
          donations={donations}
          catalog={catalog}
          gender={donor.gender}
          hrefFor={(id) => `/portal/donations/${id}`}
        />
      </Card>
    </>
  );
}
