import Link from "next/link";
import { Download } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  buttonVariants,
} from "@/components/ui";
import { BarList, ColumnChart } from "@/components/charts";
import { PAGE_SIZE, Pagination, pageFrom } from "@/components/pagination";
import { STATUS_LABEL } from "@/lib/labels";
import { requireAdmin } from "@/lib/session";
import { aggregateReport, describeFilters, filtersToQuery, getReportData, parseReportFilters, rowCells } from "@/lib/reports";

export const metadata = { title: "Báo cáo" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const f = parseReportFilters(sp);
  const page = pageFrom(typeof sp.page === "string" ? sp.page : undefined);
  const { rows, types } = await getReportData(f);
  const agg = aggregateReport(rows, f, types);
  const shown = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const exportHref = `/admin/reports/export?${filtersToQuery(f)}`;

  const stats = [
    { label: "Lượt hiến", value: agg.totals.donations.toLocaleString("vi-VN") },
    { label: "Người hiến", value: agg.totals.donors.toLocaleString("vi-VN") },
    { label: "Tổng lượng máu", value: `${agg.totals.volume.toLocaleString("vi-VN")} ml` },
    {
      label: "Tỉ lệ đủ điều kiện",
      value: agg.totals.eligibleRate == null ? "—" : `${Math.round(agg.totals.eligibleRate * 100)}%`,
      hint: agg.totals.concluded ? `trên ${agg.totals.concluded} lượt đã kết luận` : "chưa có lượt kết luận",
    },
  ];

  return (
    <>
      <PageHeader
        title="Báo cáo"
        description={describeFilters(f, types)}
        actions={
          <a href={exportHref} className={buttonVariants()} download>
            <Download /> Xuất Excel
          </a>
        }
      />

      <Card className="mb-6">
        <CardContent className="pt-5">
          <form method="get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] lg:items-end">
            <Field label="Từ ngày" htmlFor="from">
              <Input id="from" name="from" type="date" defaultValue={f.from} />
            </Field>
            <Field label="Đến ngày" htmlFor="to">
              <Input id="to" name="to" type="date" defaultValue={f.to} />
            </Field>
            <Field label="Loại hiến" htmlFor="type">
              <Select id="type" name="type" defaultValue={f.type}>
                <option value="">Tất cả</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Hình thức" htmlFor="payment">
              <Select id="payment" name="payment" defaultValue={f.payment}>
                <option value="">Tất cả</option>
                <option value="VOLUNTARY">Tự nguyện</option>
                <option value="PAID">Tính tiền</option>
              </Select>
            </Field>
            <Field label="Trạng thái" htmlFor="status">
              <Select id="status" name="status" defaultValue={f.status}>
                <option value="">Tất cả</option>
                <option value="PUBLISHED">Đã công bố</option>
                <option value="DRAFT">Chờ duyệt</option>
              </Select>
            </Field>
            <div className="flex gap-2">
              <Button type="submit">Xem</Button>
              <Link href="/admin/reports" className={buttonVariants({ variant: "outline" })}>
                Đặt lại
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-2xl font-semibold">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
            {s.hint && <p className="mt-0.5 text-xs text-muted-foreground">{s.hint}</p>}
          </Card>
        ))}
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Lượt hiến theo {agg.byMonth ? "tháng" : "ngày"}</CardTitle>
          <CardDescription>Rê chuột vào cột để xem số lượt.</CardDescription>
        </CardHeader>
        <CardContent>
          <ColumnChart data={agg.timeline} label={`Lượt hiến theo ${agg.byMonth ? "tháng" : "ngày"}`} />
        </CardContent>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Theo loại hiến</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList data={agg.byType} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Tự nguyện / Tính tiền</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList data={agg.byPayment} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Theo nhóm máu</CardTitle>
            <CardDescription>Ưu tiên nhóm máu xác nhận ở lượt hiến, chưa có thì lấy theo hồ sơ.</CardDescription>
          </CardHeader>
          <CardContent>
            <BarList data={agg.byBlood} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Kết quả và điều kiện</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div>
              <p className="mb-2 text-sm font-medium text-muted-foreground">Kết luận của bác sĩ</p>
              <BarList data={agg.byEligible} />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-muted-foreground">Xét nghiệm</p>
              <BarList data={agg.byLab} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Danh sách người hiến ({rows.length})</CardTitle>
          <a href={exportHref} className={buttonVariants({ variant: "outline", size: "sm" })} download>
            <Download /> Xuất Excel
          </a>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <EmptyState>Không có lượt hiến nào trong khoảng này.</EmptyState>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>#</TH>
                  <TH>Ngày hiến</TH>
                  <TH>Người hiến</TH>
                  <TH>Tuổi · Giới</TH>
                  <TH>Nhóm máu</TH>
                  <TH>Loại hiến</TH>
                  <TH>Hình thức</TH>
                  <TH className="text-right">Lượng</TH>
                  <TH>Kết luận</TH>
                  <TH>Trạng thái</TH>
                </tr>
              </THead>
              <TBody>
                {shown.map((r, i) => {
                  const c = rowCells(r);
                  return (
                    <TR key={r.id}>
                      <TD className="text-muted-foreground tabular-nums">{(page - 1) * PAGE_SIZE + i + 1}</TD>
                      <TD className="tabular-nums">
                        <Link href={`/admin/donations/${r.id}`} className="font-medium hover:text-primary hover:underline">
                          {c.donatedAt}
                        </Link>
                      </TD>
                      <TD>
                        <p className="font-medium">{c.fullName}</p>
                        <p className="text-xs text-muted-foreground tabular-nums">{c.cccd}</p>
                      </TD>
                      <TD className="whitespace-nowrap">
                        {c.age} · {c.gender}
                      </TD>
                      <TD>{c.blood}</TD>
                      <TD>{c.type}</TD>
                      <TD>
                        <Badge variant={r.payment === "PAID" ? "warning" : "secondary"}>{c.payment}</Badge>
                      </TD>
                      <TD className="text-right tabular-nums">{c.volumeMl ? `${c.volumeMl} ml` : "—"}</TD>
                      <TD className="whitespace-nowrap">{c.eligible}</TD>
                      <TD className="whitespace-nowrap">{STATUS_LABEL[r.status]}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
          <Pagination
            page={page}
            total={rows.length}
            makeHref={(p) => `/admin/reports?${filtersToQuery(f, p > 1 ? { page: String(p) } : {})}`}
          />
        </CardContent>
      </Card>
    </>
  );
}
