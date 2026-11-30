import { Card, CardContent, PageHeader } from "@/components/ui";
import { requireStaff } from "@/lib/session";
import { createDonor } from "../actions";
import { DonorForm } from "../donor-form";

export const metadata = { title: "Thêm người hiến" };

export default async function NewDonorPage({ searchParams }: { searchParams: Promise<{ cccd?: string }> }) {
  await requireStaff();
  const { cccd } = await searchParams;
  return (
    <>
      <PageHeader title="Thêm người hiến" />
      <Card className="max-w-3xl">
        <CardContent className="pt-5">
          <DonorForm
            action={createDonor}
            initial={cccd ? { cccd } : undefined}
            submitLabel="Tạo hồ sơ"
            cancelHref="/admin/donors"
          />
        </CardContent>
      </Card>
    </>
  );
}
