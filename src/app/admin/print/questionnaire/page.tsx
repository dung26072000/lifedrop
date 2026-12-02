import type { Donor } from "@prisma/client";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { SCREENING_LABEL } from "@/lib/labels";
import { formatNumber, testsForDonation } from "@/lib/labs";
import { GENDER_LABEL, bloodLabel } from "@/lib/labels";
import { COMMITMENT, FORM_HEADER, SECTIONS, type QuestionnaireData, readQuestionnaire } from "@/lib/questionnaire";
import { requireStaff } from "@/lib/session";
import { PrintButton } from "./print-button";

export const metadata = { title: "In phiếu đăng ký hiến máu" };

/** Số liệu khung "Dành cho cán bộ y tế" (chỉ có khi in theo lượt hiến). */
type Medical = {
  preTests: { name: string; value: string }[];
  weightKg: number | null;
  pulse: number | null;
  bp: string | null;
  generalHealth: string | null;
  assessment: "PROCEED" | "DEFER" | null;
  plannedVolumeMl: number | null;
  deferReason: string | null;
  examiner: string | null;
  collectedAt: Date | null;
  collectedVolumeMl: number | null;
  collectionNote: string | null;
  collector: string | null;
};

type Lookup = { firstTime: boolean; lastDate: Date | null; lastEligible: boolean | null };

/**
 * Phiếu đăng ký hiến máu khổ A4 theo mẫu giấy.
 * - không tham số: phiếu trắng
 * - ?donorId=: điền sẵn thông tin người hiến (kèm câu trả lời nếu có phiếu online đang chờ)
 * - ?donationId=: điền sẵn theo lượt hiến (kèm phiếu đã gắn với lượt đó)
 */
export default async function PrintQuestionnaire({
  searchParams,
}: {
  searchParams: Promise<{ donorId?: string; donationId?: string }>;
}) {
  await requireStaff();
  const sp = await searchParams;

  let donor: Donor | null = null;
  let data: QuestionnaireData | null = null;
  let excludeDonationId: string | null = null;
  let medical: Medical | null = null;

  if (sp.donationId) {
    const d = await db.donation.findUnique({
      where: { id: sp.donationId },
      include: {
        donor: true,
        questionnaire: true,
        labResults: true,
        examiner: { select: { name: true } },
        collector: { select: { name: true } },
      },
    });
    if (!d) notFound();
    donor = d.donor;
    const preCatalog = await db.labTest.findMany({ where: { group: "PRE_DONATION" }, orderBy: { sortOrder: "asc" } });
    const preTests = testsForDonation(preCatalog, d.labResults);
    medical = {
      preTests: preTests.map((t) => {
        const res = d.labResults.find((x) => x.labTestId === t.id);
        const parts = [
          res?.numericValue != null ? `${formatNumber(res.numericValue)}${t.unit ? ` ${t.unit}` : ""}` : null,
          res?.qualitative && res.qualitative !== "PENDING" ? SCREENING_LABEL[res.qualitative] : null,
        ].filter(Boolean);
        return { name: t.name, value: parts.join(", ") };
      }),
      weightKg: d.weightKg,
      pulse: d.pulse,
      bp: d.bpSystolic && d.bpDiastolic ? `${d.bpSystolic}/${d.bpDiastolic}` : null,
      generalHealth: d.generalHealth,
      assessment: d.assessment,
      plannedVolumeMl: d.plannedVolumeMl,
      deferReason: d.deferReason,
      examiner: d.examiner?.name ?? null,
      collectedAt: d.collectedAt,
      collectedVolumeMl: d.collectedVolumeMl,
      collectionNote: d.collectionNote,
      collector: d.collector?.name ?? null,
    };
    excludeDonationId = d.id;
    const q =
      d.questionnaire ??
      (await db.donorQuestionnaire.findFirst({
        where: { donorId: d.donorId, donationId: null },
        orderBy: { updatedAt: "desc" },
      }));
    data = q ? readQuestionnaire(q) : null;
  } else if (sp.donorId) {
    donor = await db.donor.findUnique({ where: { id: sp.donorId } });
    if (!donor) notFound();
    const q = await db.donorQuestionnaire.findFirst({
      where: { donorId: donor.id, donationId: null },
      orderBy: { updatedAt: "desc" },
    });
    data = q ? readQuestionnaire(q) : null;
  }

  // Tên xét nghiệm trước hiến để in sẵn trên phiếu chưa có lượt hiến
  const preNames = medical
    ? []
    : (await db.labTest.findMany({ where: { group: "PRE_DONATION", active: true }, orderBy: { sortOrder: "asc" } })).map(
        (t) => t.name,
      );

  let lookup: Lookup | null = null;
  if (donor) {
    const last = await db.donation.findFirst({
      where: { donorId: donor.id, ...(excludeDonationId ? { id: { not: excludeDonationId } } : {}) },
      orderBy: { donatedAt: "desc" },
      select: { donatedAt: true, eligible: true },
    });
    lookup = { firstTime: !last, lastDate: last?.donatedAt ?? null, lastEligible: last?.eligible ?? null };
  }

  return (
    <div className="min-h-screen bg-muted/40 py-6 print:bg-white print:py-0">
      <style>{`
        @page { size: A4; margin: 8mm 10mm; }
        @media print { html, body { background: #fff !important; } .sheet { font-size: 12px !important; } }
        .sheet { font-family: "Times New Roman", Times, serif; color: #000; }
        .dots { border-bottom: 1px dotted #000; min-height: 1.15em; }
        .box { display: inline-flex; width: 11px; height: 11px; border: 1px solid #000; align-items: center;
               justify-content: center; font-size: 10px; line-height: 1; font-weight: 700; vertical-align: -1px; }
        .sheet table { border-collapse: collapse; }
        .sheet td, .sheet th { border: 1px solid #000; }
      `}</style>

      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between gap-4 px-2 print:hidden">
        <p className="text-sm text-muted-foreground">
          {donor ? `Phiếu điền sẵn: ${donor.fullName}` : "Phiếu trắng"} · Khổ A4. Bấm &quot;In phiếu&quot; hoặc Ctrl+P.
        </p>
        <PrintButton />
      </div>

      <div className="sheet mx-auto w-[210mm] bg-white px-[10mm] py-[8mm] text-[12.5px] leading-snug shadow print:w-auto print:p-0 print:shadow-none">
        <Header donor={donor} />
        <PersonalInfo donor={donor} />
        <p className="mt-1 text-[12px] italic">
          Xin quý anh/chị vui lòng trả lời những câu hỏi ở phần dành cho người hiến máu{" "}
          <span className="font-bold not-italic">(tích dấu X vào ô <span className="box" /> thích hợp)</span>
        </p>
        <MainTable data={data} lookup={lookup} medical={medical} preNames={preNames} />
        <Footer />
      </div>
    </div>
  );
}

function Header({ donor }: { donor: Donor | null }) {
  return (
    <>
      <div className="grid grid-cols-[1fr_auto] items-start gap-4">
        <div className="text-center">
          <p className="text-[12.5px]">{FORM_HEADER.parent}</p>
          <p className="font-bold">{FORM_HEADER.unit}</p>
          <div className="mx-auto mt-0.5 w-24 border-t border-black" />
        </div>
        <div className="flex min-w-[62mm] items-end gap-1 pt-4 font-bold">
          SỐ GCNHMTN: <span className="dots flex-1 font-normal">{donor?.certificateNo ?? ""}</span>
        </div>
      </div>
      <div className="mt-2 flex justify-center gap-1">
        (Đơn vị: <span className="dots inline-block min-w-[60mm] text-center">{donor?.workplace ?? ""}</span>)
      </div>
      <h1 className="mt-2 text-center text-[17px] font-bold">{FORM_HEADER.title}</h1>
    </>
  );
}

/** Một dòng "Nhãn: ......" với phần giá trị trên đường chấm. */
function Line({ label, value, className }: { label: string; value?: string | null; className?: string }) {
  return (
    <span className={`flex min-w-0 items-end gap-1 ${className ?? ""}`}>
      <span className="shrink-0">{label}:</span>
      <span className="dots min-w-0 flex-1 truncate font-semibold">{value ?? ""}</span>
    </span>
  );
}

function PersonalInfo({ donor: d }: { donor: Donor | null }) {
  return (
    <div className="mt-2 grid gap-1">
      <div className="grid grid-cols-[1fr_44mm_32mm] gap-3">
        <Line label="Họ tên người hiến máu" value={d?.fullName.toUpperCase()} />
        <Line label="Sinh ngày" value={d ? formatDate(d.dob) : null} />
        <Line label="Giới tính" value={d ? GENDER_LABEL[d.gender] : null} />
      </div>
      <div className="grid grid-cols-[1fr_1fr_32mm] gap-3">
        <Line label="Nghề nghiệp" value={d?.occupation} />
        <Line label="Số CMND/ CCCD" value={d?.cccd} />
        <Line label="Nhóm máu" value={d?.bloodGroup ? bloodLabel(d.bloodGroup, d.rh) : null} />
      </div>
      <Line label="Địa chỉ thường trú" value={d?.address} />
      <Line label="Địa chỉ liên lạc" value={d ? (d.contactAddress ?? d.address) : null} />
      <div className="grid grid-cols-[1fr_1fr_1.3fr] gap-3">
        <Line label="ĐTDĐ" value={d?.phone} />
        <Line label="Điện thoại bàn" value={d?.landline} />
        <Line label="Email" value={d?.email} />
      </div>
    </div>
  );
}

function Box({ checked }: { checked: boolean }) {
  return <span className="box">{checked ? "X" : ""}</span>;
}

function MainTable({
  data,
  lookup,
  medical,
  preNames,
}: {
  data: QuestionnaireData | null;
  lookup: Lookup | null;
  medical: Medical | null;
  preNames: string[];
}) {
  const rows = SECTIONS.flatMap((s) => [
    ...(s.title ? [{ kind: "title" as const, n: s.n, text: s.title }] : []),
    ...s.questions.map((q) => ({ kind: "q" as const, n: s.n, sub: !!s.title, q })),
  ]);
  return (
    <table className="mt-1 w-full table-fixed">
      <colgroup>
        <col />
        <col className="w-[11mm]" />
        <col className="w-[13mm]" />
        <col className="w-[52mm]" />
      </colgroup>
      <thead>
        <tr>
          <th className="py-0.5 text-[13px]">DÀNH CHO NGƯỜI HIẾN MÁU</th>
          <th className="py-0.5 underline">Có</th>
          <th className="py-0.5 underline">Không</th>
          <th className="py-0.5 text-[12.5px] underline">THÔNG TIN TRA CỨU</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="[&>td]:border-y-0">
            {r.kind === "title" ? (
              <td colSpan={3} className="px-1.5 pt-1">
                {r.n}. {r.text}
              </td>
            ) : (
              <>
                <td className={`px-1.5 py-[1px] ${r.sub ? "pl-3" : ""}`}>
                  {r.sub ? "- " : `${r.n}. `}
                  {r.q.text}
                  {r.q.detail && (
                    <span className="flex items-end gap-1">
                      {r.q.detail.label}:
                      <span className="dots flex-1 italic">{data?.details[r.q.detail.key] ?? ""}</span>
                    </span>
                  )}
                </td>
                <td className="text-center align-top">
                  <Box checked={data?.answers[r.q.key] === "YES"} />
                </td>
                <td className="text-center align-top">
                  <Box checked={data?.answers[r.q.key] === "NO"} />
                </td>
              </>
            )}
            {i === 0 && <SideColumn rowSpan={rows.length} lookup={lookup} medical={medical} preNames={preNames} />}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Dòng "Nhãn: giá trị" trên đường chấm (cột phải). */
function Fill({ label, value, unit }: { label?: string; value?: string | number | null; unit?: string }) {
  return (
    <p className="flex items-end gap-1">
      {label && <span className="shrink-0">{label}</span>}
      <span className="dots min-w-0 flex-1 truncate text-center font-semibold">{value ?? ""}</span>
      {unit && <span className="shrink-0">{unit}</span>}
    </p>
  );
}

function SideColumn({
  rowSpan,
  lookup,
  medical: m,
  preNames,
}: {
  rowSpan: number;
  lookup: Lookup | null;
  medical: Medical | null;
  preNames: string[];
}) {
  const pre = m ? m.preTests : preNames.map((name) => ({ name, value: "" }));
  const at = m?.collectedAt ?? null;
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <td rowSpan={rowSpan} className="p-0 align-top text-[11.5px] leading-tight">
      <div className="grid gap-[3px] px-1.5 py-1">
        <p>
          <Box checked={lookup?.firstTime === true} /> Hiến máu lần đầu.
        </p>
        <p>
          <Box checked={lookup?.firstTime === false} /> Hiến máu lặp lại.
        </p>
        <Fill label="Ngày hiến gần nhất:" value={lookup?.lastDate ? formatDate(lookup.lastDate) : null} />
        <p>
          Kết quả XN: <Box checked={lookup?.lastEligible === true} /> Đạt{" "}
          <Box checked={lookup?.lastEligible === false} /> Không đạt
        </p>
        <Fill label="Lý do trì hoãn:" />
        <Fill label="Người tìm thông tin:" />
      </div>
      <div className="border-t border-black px-1.5 py-1" data-medical>
        <p className="text-center font-bold">DÀNH CHO CÁN BỘ Y TẾ</p>
        <p className="mt-0.5 text-center font-bold">XÉT NGHIỆM TRƯỚC HIẾN MÁU</p>
        <div className="grid gap-[3px]">
          {pre.map((t) => (
            <Fill key={t.name} label={`${t.name}:`} value={t.value} />
          ))}
        </div>
        <p className="mt-1 text-center font-bold">KHÁM LÂM SÀNG</p>
        <div className="grid gap-[3px]">
          <div className="grid grid-cols-2 gap-1">
            <Fill label="Cân nặng:" value={m?.weightKg} unit="Kg" />
            <Fill label="Mạch:" value={m?.pulse} unit="l/ph" />
          </div>
          <Fill label="HA:" value={m?.bp} unit="mmHg" />
          <Fill label="Tình trạng LS:" value={m?.generalHealth} />
        </div>
        <p className="mt-1 text-center font-bold">NHẬN ĐỊNH</p>
        <div className="grid gap-[3px]">
          <p className="flex items-end gap-1">
            <Box checked={m?.assessment === "PROCEED"} /> <span className="shrink-0">Dự kiến hiến máu:</span>
            <span className="dots flex-1 text-center font-semibold">{m?.plannedVolumeMl ?? ""}</span> ml
          </p>
          <p className="flex items-end gap-1">
            <Box checked={m?.assessment === "DEFER"} /> <span className="shrink-0">Ngừng hiến máu (lí do):</span>
          </p>
          <Fill value={m?.deferReason} />
          <Fill label="Người khám:" value={m?.examiner} />
        </div>
        <p className="mt-1 text-center font-bold">LẤY MÁU</p>
        <div className="grid gap-[3px]">
          <p>
            {at ? (
              <b>
                {two(at.getHours())} giờ {two(at.getMinutes())} phút, ngày {two(at.getDate())}/{two(at.getMonth() + 1)}/
                {at.getFullYear()}
              </b>
            ) : (
              "..... Giờ ..... Phút, ngày ..../..../20...."
            )}
          </p>
          <Fill label="Thể tích máu lấy được:" value={m?.collectedVolumeMl} unit="ml" />
          <p>Theo dõi quá trình tiếp nhận máu:</p>
          <Fill value={m?.collectionNote} />
          <Fill label="Người lấy máu:" value={m?.collector} />
        </div>
      </div>
    </td>
  );
}

function Footer() {
  return (
    <table className="mt-[-1px] w-full table-fixed break-inside-avoid">
      <colgroup>
        <col className="w-[42%]" />
        <col />
        <col className="w-[52mm]" />
      </colgroup>
      <tbody>
        <tr>
          <td className="px-2 py-1 text-justify align-top text-[12px]">{COMMITMENT}</td>
          <td className="px-2 py-1 text-center align-top">
            Ngày ..... /..... / 20.....
            <br />
            Người hiến máu
            <br />
            <span className="italic">(Ký và ghi rõ họ tên)</span>
            <div className="h-14" />
          </td>
          <td className="px-2 py-1 text-center align-top">
            Xác nhận của Bác sĩ
            <br />
            <span className="italic">(Ký, ghi rõ họ tên)</span>
          </td>
        </tr>
      </tbody>
    </table>
  );
}
