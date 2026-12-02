import { Card, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { DoctorForm } from "./doctor-form";

export const metadata = { title: "Bác sĩ" };

export default async function DoctorsPage() {
  await requireAdmin();
  const doctors = await db.doctor.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    include: { _count: { select: { examined: true, collected: true, concluded: true } } },
  });
  return (
    <>
      <PageHeader
        title="Bác sĩ"
        description="Danh sách bác sĩ / cán bộ y tế để chọn làm người khám, người lấy máu và bác sĩ kết luận. Tên bác sĩ kết luận hiện trên kết quả gửi người hiến."
      />
      <Card className="max-w-3xl">
        {doctors.length === 0 ? (
          <EmptyState>Chưa có bác sĩ nào.</EmptyState>
        ) : (
          <div className="divide-y">
            {doctors.map((d) => (
              <DoctorForm
                key={d.id}
                doctor={{
                  id: d.id,
                  name: d.name,
                  active: d.active,
                  count: d._count.examined + d._count.collected + d._count.concluded,
                }}
              />
            ))}
          </div>
        )}
      </Card>
      <Card className="mt-6 max-w-3xl">
        <CardHeader className="pb-0">
          <CardTitle>Thêm bác sĩ</CardTitle>
          <CardDescription>Ghi họ tên kèm chức danh nếu muốn hiện trên kết quả, vd. &quot;BS. Nguyễn Văn A&quot;.</CardDescription>
        </CardHeader>
        <DoctorForm />
      </Card>
    </>
  );
}
