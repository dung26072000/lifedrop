import ExcelJS from "exceljs";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { crossTabs, describeFilters, getReportData, parseReportFilters, rowCells } from "@/lib/reports";

export const dynamic = "force-dynamic";

const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3E4E4" } };

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true };
  row.alignment = { vertical: "middle", wrapText: true };
  row.eachCell((c) => {
    c.fill = HEADER_FILL;
    c.border = { bottom: { style: "thin", color: { argb: "FFBBBBBB" } } };
  });
}

function addTitle(ws: ExcelJS.Worksheet, title: string, subtitle: string, cols: number) {
  ws.addRow([title]).font = { bold: true, size: 14 };
  ws.addRow([subtitle]).font = { italic: true, color: { argb: "FF666666" } };
  ws.mergeCells(1, 1, 1, cols);
  ws.mergeCells(2, 1, 2, cols);
  ws.addRow([]);
}

export async function GET(req: Request) {
  const session = await auth();
  if (session?.user.kind !== "staff") return new Response("Chưa đăng nhập", { status: 401 });
  const staff = await db.staffUser.findUnique({ where: { id: session.user.id } });
  if (!staff?.active || staff.role !== "ADMIN") return new Response("Không có quyền", { status: 403 });

  const url = new URL(req.url);
  const f = parseReportFilters(Object.fromEntries(url.searchParams));
  const { rows, types } = await getReportData(f);
  const filterText = describeFilters(f, types);

  const wb = new ExcelJS.Workbook();
  wb.creator = "LifeDrop";
  wb.created = new Date();

  /* Sheet 1: danh sách */
  const list = wb.addWorksheet("Danh sách");
  const cols: [string, number][] = [
    ["STT", 6],
    ["Ngày hiến", 12],
    ["Họ tên", 26],
    ["CCCD", 15],
    ["Ngày sinh", 12],
    ["Tuổi", 6],
    ["Giới tính", 9],
    ["Nhóm máu", 10],
    ["Điện thoại", 13],
    ["Địa chỉ", 30],
    ["Loại hiến", 18],
    ["Hình thức", 11],
    ["Địa điểm", 20],
    ["Lượng (ml)", 10],
    ["Kết luận", 14],
    ["Xét nghiệm", 24],
    ["Trạng thái", 12],
  ];
  addTitle(list, "DANH SÁCH NGƯỜI HIẾN MÁU", filterText, cols.length);
  cols.forEach(([, w], i) => (list.getColumn(i + 1).width = w));
  styleHeader(list.addRow(cols.map(([h]) => h)));
  const headerRow = list.rowCount;
  rows.forEach((r, i) => {
    const c = rowCells(r);
    list.addRow([
      i + 1,
      c.donatedAt,
      c.fullName,
      c.cccd,
      c.dob,
      c.age,
      c.gender,
      c.blood,
      c.phone,
      c.address,
      c.type,
      c.payment,
      c.location,
      c.volumeMl ?? "",
      c.eligible,
      c.lab,
      c.status,
    ]);
  });
  list.getColumn(4).numFmt = "@";
  list.getColumn(9).numFmt = "@";
  list.views = [{ state: "frozen", ySplit: headerRow }];
  list.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: cols.length } };
  const totalRow = list.addRow(["", "", `Tổng: ${rows.length} lượt`, "", "", "", "", "", "", "", "", "", "", rows.reduce((s, r) => s + (r.volumeMl ?? 0), 0)]);
  totalRow.font = { bold: true };

  const tabs = crossTabs(rows, types);

  /* Sheet 2: theo ngày */
  const byDay = wb.addWorksheet("Theo ngày");
  const dayHead = ["Ngày", ...tabs.usedTypes.map((t) => t.name), "Tự nguyện", "Tính tiền", "Tổng"];
  addTitle(byDay, "SỐ LƯỢT HIẾN THEO NGÀY", filterText, dayHead.length);
  styleHeader(byDay.addRow(dayHead));
  byDay.views = [{ state: "frozen", ySplit: byDay.rowCount }];
  for (const d of tabs.byDay) byDay.addRow([d.date, ...d.perType, d.voluntary, d.paid, d.total]);
  byDay.addRow([
    "Tổng",
    ...tabs.usedTypes.map((_, i) => tabs.byDay.reduce((s, d) => s + d.perType[i], 0)),
    tabs.byDay.reduce((s, d) => s + d.voluntary, 0),
    tabs.byDay.reduce((s, d) => s + d.paid, 0),
    rows.length,
  ]).font = { bold: true };
  dayHead.forEach((h, i) => (byDay.getColumn(i + 1).width = Math.max(12, h.length + 2)));

  /* Sheet 3: theo loại */
  const byType = wb.addWorksheet("Theo loại");
  const typeHead = ["Loại hiến", "Số lượt", "Số người", "Tổng lượng (ml)", "Tự nguyện", "Tính tiền"];
  addTitle(byType, "SỐ LƯỢT HIẾN THEO LOẠI", filterText, typeHead.length);
  styleHeader(byType.addRow(typeHead));
  for (const t of tabs.byType) byType.addRow([t.name, t.donations, t.donors, t.volume, t.voluntary, t.paid]);
  byType.addRow([
    "Tổng",
    rows.length,
    new Set(rows.map((r) => r.donorId)).size,
    rows.reduce((s, r) => s + (r.volumeMl ?? 0), 0),
    tabs.byType.reduce((s, t) => s + t.voluntary, 0),
    tabs.byType.reduce((s, t) => s + t.paid, 0),
  ]).font = { bold: true };
  [24, 10, 10, 16, 12, 12].forEach((w, i) => (byType.getColumn(i + 1).width = w));

  const buf = await wb.xlsx.writeBuffer();
  const filename = `bao-cao-hien-mau_${f.from}_${f.to}.xlsx`;
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
