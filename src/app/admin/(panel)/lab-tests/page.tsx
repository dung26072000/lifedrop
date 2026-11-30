import { Card, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { LAB_GROUPS } from "@/lib/labs";
import { requireAdmin } from "@/lib/session";
import { LabTestForm } from "./lab-test-form";

export const metadata = { title: "Danh mục xét nghiệm" };

export default async function LabTestsPage() {
  await requireAdmin();
  const tests = await db.labTest.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const nextOrder = (tests.at(-1)?.sortOrder ?? 0) + 10;
  return (
    <>
      <PageHeader
        title="Danh mục xét nghiệm"
        description="Các xét nghiệm hiện ở bước Xét nghiệm khi nhập lượt hiến. Tắt “Đang dùng” để ẩn khỏi lượt hiến mới; lượt cũ vẫn giữ kết quả."
      />
      <div className="grid gap-6">
        {LAB_GROUPS.map((g) => {
          const list = tests.filter((t) => t.group === g.key);
          return (
            <Card key={g.key}>
              <CardHeader className="pb-0">
                <CardTitle>{g.label}</CardTitle>
                <CardDescription>{list.length} xét nghiệm</CardDescription>
              </CardHeader>
              <div className="divide-y">
                {list.map((t) => (
                  <LabTestForm key={t.id} test={t} />
                ))}
              </div>
            </Card>
          );
        })}
        <Card className="border-primary/30">
          <CardHeader className="pb-0">
            <CardTitle>Thêm xét nghiệm</CardTitle>
          </CardHeader>
          <LabTestForm nextOrder={nextOrder} />
        </Card>
      </div>
    </>
  );
}
