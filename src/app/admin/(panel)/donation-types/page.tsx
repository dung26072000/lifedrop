import { Card, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { TypeForm } from "./type-form";

export const metadata = { title: "Loại hiến" };

export default async function DonationTypesPage() {
  await requireAdmin();
  const types = await db.donationType.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { donations: true } } },
  });
  return (
    <>
      <PageHeader
        title="Loại hiến"
        description="Số ngày chờ dùng để tính ngày được hiến lại. Đổi số ngày chỉ áp dụng cho lượt hiến nhập hoặc sửa sau đó."
      />
      <Card className="max-w-4xl">
        <div className="divide-y">
          {types.map((t) => (
            <TypeForm
              key={t.id}
              type={{ id: t.id, name: t.name, intervalDays: t.intervalDays, active: t.active, count: t._count.donations }}
            />
          ))}
        </div>
      </Card>
      <Card className="mt-6 max-w-4xl">
        <CardHeader className="pb-0">
          <CardTitle>Thêm loại hiến</CardTitle>
          <CardDescription>Ví dụ: Huyết tương, Hồng cầu…</CardDescription>
        </CardHeader>
        <TypeForm />
      </Card>
    </>
  );
}
