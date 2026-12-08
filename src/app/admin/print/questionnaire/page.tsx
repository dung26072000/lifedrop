import type { Donor } from "@prisma/client";
import bwipjs from "bwip-js/node";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { RH_LABEL, SCREENING_LABEL } from "@/lib/labels";
import { formatNumber, methodLabel } from "@/lib/labs";
import { COMMITMENT, FORM_CODE, FORM_HEADER, SECTIONS, type QuestionnaireData, readQuestionnaire } from "@/lib/questionnaire";
import { requireStaff } from "@/lib/session";
import { PrintButton } from "./print-button";

export const metadata = { title: "In phiếu đăng ký hiến máu" };

/** Số liệu khung "Dành cho cán bộ y tế" (chỉ có khi in theo lượt hiến). */
type Medical = {
  weightKg: number | null;
  pulse: number | null;
  bpSystolic: number | null;
  bpDiastolic: number | null;
  generalHealth: string | null;
  assessment: "PROCEED" | "DEFER" | null;
  plannedVolumeMl: number | null;
  deferReason: string | null;
  examiner: string | null;
  hbTester: string | null;
  hbvTester: string | null;
  donatedAt: Date;
  volumeMl: number | null;
  reaction: string | null;
  collector: string | null;
  bloodGroup: string | null;
  rh: string | null;
  resultCopier: string | null;
  labsEnteredBy: string | null;
  /** Kết quả theo mã xét nghiệm (HB, PLT, HBSAG_RAPID, HBSAG, HCV, HIV, SYPHILIS, MALARIA). */
  labs: Record<string, string>;
};

/**
 * Phiếu đăng ký hiến máu khổ A4 theo mẫu BM01 QTKT-HH.
 * - không tham số: phiếu trắng
 * - ?donorId=: điền sẵn thông tin người hiến (kèm câu trả lời nếu có phiếu online đang chờ)
 * - ?donationId=: điền sẵn theo lượt hiến (kèm phiếu đã gắn và khung cán bộ y tế)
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
  let medical: Medical | null = null;

  if (sp.donationId) {
    const d = await db.donation.findUnique({
      where: { id: sp.donationId },
      include: {
        donor: true,
        questionnaire: true,
        labResults: { include: { labTest: { select: { code: true, unit: true, hasMethod: true } } } },
        examiner: { select: { name: true } },
        collector: { select: { name: true } },
        hbTester: { select: { name: true } },
        hbvTester: { select: { name: true } },
        resultCopier: { select: { name: true } },
        labsEnteredBy: { select: { name: true } },
      },
    });
    if (!d) notFound();
    donor = d.donor;
    const labs: Record<string, string> = {};
    for (const r of d.labResults) {
      labs[r.labTest.code] = [
        r.numericValue != null ? `${formatNumber(r.numericValue)}${r.labTest.unit ? ` ${r.labTest.unit}` : ""}` : null,
        r.qualitative && r.qualitative !== "PENDING" ? SCREENING_LABEL[r.qualitative] : null,
        r.labTest.hasMethod && methodLabel(r) ? `PP: ${methodLabel(r)}` : null,
      ]
        .filter(Boolean)
        .join(", ");
    }
    medical = {
      weightKg: d.weightKg,
      pulse: d.pulse,
      bpSystolic: d.bpSystolic,
      bpDiastolic: d.bpDiastolic,
      generalHealth: d.generalHealth,
      assessment: d.assessment,
      plannedVolumeMl: d.plannedVolumeMl,
      deferReason: d.deferReason,
      examiner: d.examiner?.name ?? null,
      hbTester: d.hbTester?.name ?? null,
      hbvTester: d.hbvTester?.name ?? null,
      donatedAt: d.donatedAt,
      volumeMl: d.volumeMl,
      reaction: d.reaction,
      collector: d.collector?.name ?? null,
      bloodGroup: d.confirmedBloodGroup,
      rh: d.confirmedRh ? RH_LABEL[d.confirmedRh] : null,
      resultCopier: d.resultCopier?.name ?? null,
      labsEnteredBy: d.labsEnteredBy?.name ?? null,
      labs,
    };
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
        .barcode svg { height: 13mm; width: auto; }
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
          Xin quý vị vui lòng đọc kỹ và trả lời những câu hỏi sau{" "}
          <span className="not-italic">
            (đánh dấu <b>X</b> vào ô <span className="box" /> Có hoặc Không)
          </span>
        </p>
        <MainTable data={data} medical={medical} female={donor ? donor.gender === "FEMALE" : null} />
        <Footer />
        <Stub donor={donor} medical={medical} />
      </div>
    </div>
  );
}

/** Mã vạch Code 128 của số CCCD (SVG dựng phía server). */
function Barcode({ text }: { text: string }) {
  const svg = bwipjs.toSVG({ bcid: "code128", text, height: 9, includetext: true, textxalign: "center", textsize: 9 });
  return <div className="barcode" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Header({ donor }: { donor: Donor | null }) {
  return (
    <>
      <div className="grid grid-cols-[auto_1fr_62mm] items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-bv.png" alt="Logo bệnh viện" className="h-[14mm] w-auto" />
        <div className="text-center">
          <p className="text-[12.5px]">{FORM_HEADER.parent}</p>
          <p className="font-bold">{FORM_HEADER.unit}</p>
          <div className="mx-auto mt-0.5 w-24 border-t border-black" />
        </div>
        <div className="flex min-h-[15mm] flex-col items-center justify-start">
          {donor ? (
            <Barcode text={donor.cccd} />
          ) : (
            <p className="self-start">Barcode:</p>
          )}
        </div>
      </div>
      <div className="flex items-end justify-between">
        <span className="w-[30mm]" />
        <h1 className="mt-1 text-center text-[17px] font-bold">{FORM_HEADER.title}</h1>
        <span className="w-[30mm] text-right text-[10px] italic">{FORM_CODE}</span>
      </div>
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

function Box({ checked }: { checked: boolean }) {
  return <span className="box">{checked ? "X" : ""}</span>;
}

function GenderBoxes({ donor: d }: { donor: Donor | null }) {
  return (
    <span className="flex items-end gap-2 whitespace-nowrap">
      Giới: Nam <Box checked={d?.gender === "MALE"} /> Nữ <Box checked={d?.gender === "FEMALE"} />
    </span>
  );
}

function PersonalInfo({ donor: d }: { donor: Donor | null }) {
  return (
    <div className="mt-2 grid gap-1">
      <div className="grid grid-cols-[1fr_44mm_auto] gap-3">
        <Line label="Họ và tên" value={d?.fullName.toUpperCase()} />
        <Line label="Ngày sinh" value={d ? formatDate(d.dob) : null} />
        <GenderBoxes donor={d} />
      </div>
      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <Line label="Nghề nghiệp" value={d?.occupation} />
        <Line label="Cơ quan/Trường, lớp" value={d?.workplace} />
      </div>
      <Line label="Địa chỉ thường trú" value={d?.address} />
      <Line label="Địa chỉ liên lạc" value={d ? (d.contactAddress ?? d.address) : null} />
      <Line label="Số điện thoại liên hệ" value={d?.phone} />
      <div className="grid grid-cols-[1fr_1fr] gap-3">
        <Line label="Số CCCD/Quân nhân" value={d?.cccd} />
        <Line label="Nơi cấp" value={d?.cccdIssuedPlace} />
      </div>
    </div>
  );
}

const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];

function MainTable({
  data,
  medical,
  female,
}: {
  data: QuestionnaireData | null;
  medical: Medical | null;
  /** null = phiếu trắng (in đủ câu ⑦). */
  female: boolean | null;
}) {
  const rows = SECTIONS.flatMap((s) => {
    const na = s.femaleOnly && female === false;
    return [
      ...(s.title ? [{ kind: "title" as const, n: s.n, text: s.title }] : []),
      ...s.questions.map((q) => ({ kind: "q" as const, n: s.n, sub: !!s.title, q, na })),
    ];
  });
  return (
    <table className="mt-1 w-full table-fixed">
      <colgroup>
        <col />
        <col className="w-[10mm]" />
        <col className="w-[12mm]" />
        <col className="w-[62mm]" />
      </colgroup>
      <thead>
        <tr>
          <th className="py-0.5 text-[13px]">DÀNH CHO NGƯỜI HIẾN MÁU</th>
          <th className="py-0.5">Có</th>
          <th className="py-0.5">Không</th>
          <th className="py-0.5 text-[13px]">DÀNH CHO CÁN BỘ Y TẾ</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="[&>td]:border-y-0">
            {r.kind === "title" ? (
              <td colSpan={3} className="px-1.5 pt-1">
                {CIRCLED[r.n - 1]} {r.text}
              </td>
            ) : (
              <>
                <td className={`px-1.5 py-[1px] ${r.sub ? "pl-4" : ""}`}>
                  {r.sub ? "- " : `${CIRCLED[r.n - 1]} `}
                  {r.q.text}
                  {r.q.detail && (
                    <span className="flex items-end gap-1">
                      {r.q.detail.label}:
                      <span className="dots flex-1 italic">{data?.details[r.q.detail.key] ?? ""}</span>
                    </span>
                  )}
                </td>
                <td className="text-center align-top">{!r.na && <Box checked={data?.answers[r.q.key] === "YES"} />}</td>
                <td className="text-center align-top">{!r.na && <Box checked={data?.answers[r.q.key] === "NO"} />}</td>
              </>
            )}
            {i === 0 && <MedicalColumn rowSpan={rows.length} medical={medical} />}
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

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-center font-bold first:mt-0">{children}</p>;
}

/** Khung "Dành cho cán bộ y tế" theo đúng thứ tự trên phiếu BM01. */
function MedicalColumn({ rowSpan, medical: m }: { rowSpan: number; medical: Medical | null }) {
  const lab = (code: string) => m?.labs[code] ?? "";
  const two = (n: number) => String(n).padStart(2, "0");
  const day = m?.donatedAt;
  return (
    <td rowSpan={rowSpan} className="p-0 align-top text-[11.5px] leading-tight">
      <div className="grid gap-[3px] px-1.5 py-1" data-medical>
        <Heading>KHÁM LÂM SÀNG</Heading>
        <Fill label="Cân nặng:" value={m?.weightKg} unit="Kg" />
        <Fill label="Mạch:" value={m?.pulse} unit="lần/phút" />
        <p className="flex items-end gap-1">
          <span className="shrink-0">HA:</span>
          <span className="dots flex-1 text-center font-semibold">{m?.bpSystolic ?? ""}</span>/
          <span className="dots flex-1 text-center font-semibold">{m?.bpDiastolic ?? ""}</span>
          <span className="shrink-0">mmHg</span>
        </p>
        <Fill label="Tình trạng LS:" value={m?.generalHealth} />

        <Heading>KẾT LUẬN</Heading>
        <p className="flex items-center gap-2">
          Hiến máu được: 350 ml <Box checked={m?.assessment === "PROCEED" && m.plannedVolumeMl === 350} />
          <span>250 ml</span> <Box checked={m?.assessment === "PROCEED" && m.plannedVolumeMl === 250} />
        </p>
        {m?.assessment === "DEFER" && <Fill label="Ngừng hiến:" value={m.deferReason ?? "Có"} />}
        <Fill label="Người khám:" value={m?.examiner} />

        <Heading>XÉT NGHIỆM TRƯỚC HM</Heading>
        <Fill label="HST:" value={lab("HB")} />
        <Fill label="PLT:" value={lab("PLT")} />
        <Fill label="Người XN:" value={m?.hbTester} />
        <Fill label="HBV:" value={lab("HBSAG_RAPID")} />
        <Fill label="Người XN:" value={m?.hbvTester} />

        <Heading>LẤY MÁU</Heading>
        <p>
          {day && m?.volumeMl ? (
            <b>
              Ngày {two(day.getUTCDate())}/{two(day.getUTCMonth() + 1)}/{day.getUTCFullYear()}
            </b>
          ) : (
            "Ngày ...../...../20....."
          )}
        </p>
        <Fill label="Lượng máu:" value={m?.volumeMl} unit="ml" />
        <Fill label="Phản ứng:" value={m?.reaction} />
        <Fill label="Người lấy máu:" value={m?.collector} />

        <Heading>XÉT NGHIỆM SAU HIẾN MÁU</Heading>
        <div className="grid grid-cols-2 gap-1">
          <Fill label="Nhóm máu ABO" value={m?.bloodGroup} />
          <Fill label="Rh(D)" value={m?.rh} />
        </div>
        <Fill label="HBV" value={lab("HBSAG")} />
        <Fill label="HCV" value={lab("HCV")} />
        <Fill label="HIV" value={lab("HIV")} />
        <Fill label="GM" value={lab("SYPHILIS")} />
        <Fill label="Sốt rét" value={lab("MALARIA")} />
        <Fill label="Người sao KQ xét nghiệm:" value={m?.resultCopier} />
        <Fill label="Người nhập máy tính:" value={m?.labsEnteredBy} />
      </div>
    </td>
  );
}

function Footer() {
  return (
    <table className="mt-[-1px] w-full table-fixed break-inside-avoid">
      <colgroup>
        <col className="w-[58%]" />
        <col />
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
        </tr>
      </tbody>
    </table>
  );
}

/** Cuống phiếu "PHIẾU HIẾN MÁU TÌNH NGUYỆN" (cắt rời, đưa người hiến giữ). */
function Stub({ donor: d, medical: m }: { donor: Donor | null; medical: Medical | null }) {
  return (
    <div className="mt-3 break-inside-avoid border-t border-dashed border-black pt-2">
      <p className="text-[11px] italic">
        Để thuận tiện cho công tác quản lý người hiến máu, xin quý vị vui lòng hoàn thành các thông tin sau:
      </p>
      <h2 className="mt-1 text-center text-[14px] font-bold">PHIẾU HIẾN MÁU TÌNH NGUYỆN</h2>
      <div className="mt-1 grid gap-1">
        <div className="grid grid-cols-[1fr_auto_44mm] gap-3">
          <Line label="Họ và tên" value={d?.fullName.toUpperCase()} />
          <GenderBoxes donor={d} />
          <Line label="Ngày sinh" value={d ? formatDate(d.dob) : null} />
        </div>
        <Line label="Địa chỉ thường trú" value={d?.address} />
        <Line label="Địa chỉ liên lạc" value={d ? (d.contactAddress ?? d.address) : null} />
        <div className="grid grid-cols-[1fr_1.5fr] gap-3">
          <Line label="Lượng máu (ml)" value={m?.volumeMl != null ? String(m.volumeMl) : null} />
          <Line label="Người lấy máu" value={m?.collector} />
        </div>
      </div>
    </div>
  );
}
