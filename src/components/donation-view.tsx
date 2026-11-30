import type { Donation, DonationLabResult, DonationType, Gender, LabTest, ScreeningResult } from "@prisma/client";
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { SCREENING_LABEL, bloodLabel } from "@/lib/labels";
import {
  FLAG_LABEL,
  FLAG_VARIANT,
  LAB_GROUPS,
  flagsOf,
  formatNumber,
  formatRef,
  hasNumber,
  hasQualitative,
  labSummary,
  testsForDonation,
  type LabSummary,
} from "@/lib/labs";
import { daysUntil, formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function ScreeningBadge({ value }: { value: ScreeningResult }) {
  const variant = value === "POSITIVE" ? "destructive" : value === "NEGATIVE" ? "success" : "warning";
  return <Badge variant={variant}>{SCREENING_LABEL[value]}</Badge>;
}

/** Nhãn ngắn cho tóm tắt xét nghiệm của một lượt hiến. */
export function LabSummaryBadge({ summary, detailed }: { summary: LabSummary; detailed?: boolean }) {
  if (summary.status === "NONE") return <Badge variant="secondary">Không có XN</Badge>;
  if (summary.status === "POSITIVE") return <Badge variant="destructive">Có dương tính</Badge>;
  if (summary.status === "ABNORMAL")
    return <Badge variant="warning">{summary.abnormal} chỉ số bất thường{detailed && summary.missing ? ` · thiếu ${summary.missing}` : ""}</Badge>;
  if (summary.status === "PENDING")
    return <Badge variant="secondary">{detailed ? `Thiếu ${summary.missing}/${summary.total}` : "Chờ kết quả"}</Badge>;
  return <Badge variant="success">Bình thường</Badge>;
}

export function NextDonationCard({ date }: { date: Date | null }) {
  const days = date ? daysUntil(date) : null;
  const ready = days !== null && days <= 0;
  return (
    <Card className={cn("overflow-hidden", ready ? "border-success/40" : "border-primary/30")}>
      <div className={cn("flex items-center gap-4 p-5", ready ? "bg-success/8" : "bg-primary/6")}>
        <div
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-full",
            ready ? "bg-success/15 text-success" : "bg-primary/12 text-primary",
          )}
        >
          {ready ? <CheckCircle2 className="size-6" /> : <CalendarClock className="size-6" />}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Ngày được hiến tiếp theo</p>
          {date ? (
            <>
              <p className="text-2xl font-semibold tabular-nums">{formatDate(date)}</p>
              <p className={cn("text-sm font-medium", ready ? "text-success" : "text-primary")}>
                {ready ? "Bạn đã có thể hiến máu lại" : `Còn ${days} ngày`}
              </p>
            </>
          ) : (
            <p className="text-lg font-medium">Chưa có lượt hiến nào được công bố</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{value ?? "—"}</dd>
    </div>
  );
}

const unit = (v: number | null | undefined, u: string) => (v == null ? "—" : `${formatNumber(v)} ${u}`);

/** Bảng kết quả xét nghiệm theo nhóm. */
export function LabResultsTable({
  tests,
  results,
  gender,
  bloodGroup,
}: {
  tests: LabTest[];
  results: DonationLabResult[];
  gender: Gender;
  bloodGroup?: string | null;
}) {
  const byTest = new Map(results.map((r) => [r.labTestId, r]));
  return (
    <div className="grid gap-5">
      {LAB_GROUPS.map((g) => {
        const list = tests.filter((t) => t.group === g.key);
        if (list.length === 0) return null;
        return (
          <div key={g.key}>
            <h4 className="mb-2 text-sm font-semibold text-muted-foreground">{g.label}</h4>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b bg-muted/60 text-left text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Xét nghiệm</th>
                    <th className="px-4 py-2 font-medium">Kết quả</th>
                    <th className="px-4 py-2 font-medium">Tham chiếu</th>
                    <th className="px-4 py-2 font-medium">Đánh giá</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {g.key === "PRE_DONATION" && bloodGroup && (
                    <tr>
                      <td className="px-4 py-2.5">Nhóm máu (ABO/Rh)</td>
                      <td className="px-4 py-2.5 font-medium">{bloodGroup}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">—</td>
                      <td className="px-4 py-2.5" />
                    </tr>
                  )}
                  {list.map((t) => {
                    const r = byTest.get(t.id);
                    const flags = flagsOf(t, r, gender);
                    const bad = flags.some((f) => f === "LOW" || f === "HIGH" || f === "POSITIVE");
                    return (
                      <tr key={t.id} className={cn(bad && "bg-destructive/5")}>
                        <td className="px-4 py-2.5">
                          {t.name}
                          {r?.note && <p className="text-xs text-muted-foreground">{r.note}</p>}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {hasNumber(t) && r?.numericValue != null && (
                              <span className={cn("font-semibold tabular-nums", bad && "text-destructive")}>
                                {formatNumber(r.numericValue)} {t.unit}
                              </span>
                            )}
                            {hasQualitative(t) && r?.qualitative && r.qualitative !== "PENDING" && (
                              <ScreeningBadge value={r.qualitative} />
                            )}
                            {!r && <span className="text-muted-foreground">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground tabular-nums">
                          {formatRef(t, gender)} {hasNumber(t) && t.unit}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {flags.map((f) => (
                              <Badge key={f} variant={FLAG_VARIANT[f]}>
                                {FLAG_LABEL[f]}
                              </Badge>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export type DonationWithLabs = Donation & { donationType: DonationType; labResults: DonationLabResult[] };

export function DonationDetail({
  donation,
  catalog,
  gender,
}: {
  donation: DonationWithLabs;
  catalog: LabTest[];
  gender: Gender;
}) {
  const d = donation;
  const tests = testsForDonation(catalog, d.labResults);
  const summary = labSummary(tests, d.labResults, gender);
  const tone =
    summary.status === "POSITIVE"
      ? { icon: ShieldAlert, cls: "text-destructive", border: "border-destructive/40", text: "Có kết quả dương tính. Vui lòng liên hệ cơ sở y tế để được tư vấn." }
      : summary.status === "ABNORMAL"
        ? { icon: AlertTriangle, cls: "text-warning", border: "border-warning/50", text: `Có ${summary.abnormal} chỉ số nằm ngoài khoảng tham chiếu.` }
        : summary.status === "PENDING"
          ? { icon: Clock, cls: "text-muted-foreground", border: "", text: `Còn ${summary.missing}/${summary.total} xét nghiệm chưa có kết quả.` }
          : { icon: ShieldCheck, cls: "text-success", border: "border-success/40", text: "Các xét nghiệm trong giới hạn bình thường, sàng lọc âm tính." };
  const Icon = tone.icon;

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin hiến</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <Row label="Ngày hiến" value={formatDate(d.donatedAt)} />
              <Row label="Loại hiến" value={d.donationType.name} />
              <Row label="Địa điểm" value={d.location} />
              <Row label="Lượng" value={unit(d.volumeMl, "ml")} />
              <Row label="Hiến lại từ" value={formatDate(d.nextEligibleDate)} />
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Khám lâm sàng</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <Row label="Cân nặng" value={unit(d.weightKg, "kg")} />
              <Row
                label="Huyết áp"
                value={d.bpSystolic && d.bpDiastolic ? `${d.bpSystolic}/${d.bpDiastolic} mmHg` : "—"}
              />
              <Row label="Mạch" value={unit(d.pulse, "lần/phút")} />
              <Row label="Nhiệt độ" value={unit(d.temperature, "°C")} />
              <Row label="Tình trạng chung" value={d.generalHealth} />
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card className={tone.border}>
        <CardHeader className="flex-row items-center gap-3">
          <Icon className={cn("size-6 shrink-0", tone.cls)} />
          <div>
            <CardTitle>Kết quả xét nghiệm</CardTitle>
            <p className="text-sm text-muted-foreground">{tone.text}</p>
          </div>
        </CardHeader>
        <CardContent>
          <LabResultsTable
            tests={tests}
            results={d.labResults}
            gender={gender}
            bloodGroup={d.confirmedBloodGroup ? bloodLabel(d.confirmedBloodGroup, d.confirmedRh) : null}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Kết luận</CardTitle>
          {d.eligible != null && (
            <Badge variant={d.eligible ? "success" : "destructive"}>
              {d.eligible ? "Đủ điều kiện hiến máu" : "Không đủ điều kiện"}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <p className="whitespace-pre-line">{d.conclusion || "—"}</p>
          {d.doctorNote && (
            <div className="rounded-md bg-muted p-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">Ghi chú của bác sĩ</p>
              <p className="whitespace-pre-line">{d.doctorNote}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
