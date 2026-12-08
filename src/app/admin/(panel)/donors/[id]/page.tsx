import { RareBloodBadge } from "@/components/rare-blood-badge";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Plus, Printer } from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  buttonVariants,
} from "@/components/ui";
import { NextDonationCard } from "@/components/donation-view";
import { DonationList } from "@/components/donation-list";
import { db } from "@/lib/db";
import { ageFromDob, formatDate } from "@/lib/dates";
import { GENDER_LABEL, bloodLabel } from "@/lib/labels";
import { getNextEligibleDate } from "@/lib/queries";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Hồ sơ người hiến" };

export default async function DonorDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const donor = await db.donor.findUnique({
    where: { id },
    include: {
      donations: { include: { donationType: true, labResults: true }, orderBy: { donatedAt: "desc" } },
      createdByStaff: { select: { name: true } },
    },
  });
  if (!donor) notFound();
  const [nextDate, catalog] = await Promise.all([getNextEligibleDate(donor.id, false), db.labTest.findMany()]);

  const info: [string, React.ReactNode][] = [
    ["CCCD", donor.cccd],
    ...(donor.cccdIssuedPlace ? ([["Nơi cấp CCCD", donor.cccdIssuedPlace]] as [string, React.ReactNode][]) : []),
    ["Ngày sinh", `${formatDate(donor.dob)} (${ageFromDob(donor.dob)} tuổi)`],
    ["Giới tính", GENDER_LABEL[donor.gender]],
    [
      "Nhóm máu",
      <span key="b" className="inline-flex flex-wrap items-center justify-end gap-2">
        {bloodLabel(donor.bloodGroup, donor.rh)}
        {donor.rareBlood && <RareBloodBadge note={donor.rareBloodNote} />}
      </span>,
    ],
    ...(donor.rareBlood ? ([["Loại hiếm", donor.rareBloodNote ?? "—"]] as [string, React.ReactNode][]) : []),
    ["Điện thoại", donor.phone],
    ...(donor.landline ? ([["Điện thoại bàn", donor.landline]] as [string, React.ReactNode][]) : []),
    ["Email", donor.email ?? "—"],
    ["Địa chỉ thường trú", donor.address ?? "—"],
    ...(donor.contactAddress
      ? ([["Địa chỉ liên lạc", donor.contactAddress]] as [string, React.ReactNode][])
      : []),
    ["Nghề nghiệp", donor.occupation ?? "—"],
    ["Đơn vị", donor.workplace ?? "—"],
    ["Số GCNHMTN", donor.certificateNo ?? "—"],
    ["Tạo bởi", donor.createdByStaff?.name ?? "Người hiến tự đăng ký"],
  ];

  return (
    <>
      {sp.created && <Alert variant="success" className="mb-4">Đã tạo hồ sơ người hiến.</Alert>}
      {sp.saved && <Alert variant="success" className="mb-4">Đã lưu hồ sơ.</Alert>}
      <PageHeader
        title={donor.fullName}
        description={
          donor.passwordHash ? (
            <Badge variant="success">Đã có tài khoản</Badge>
          ) : (
            <Badge variant="secondary">Chưa đăng ký tài khoản</Badge>
          )
        }
        actions={
          <>
            <a
              href={`/admin/print/questionnaire?donorId=${donor.id}`}
              target="_blank"
              rel="noopener"
              className={buttonVariants({ variant: "outline" })}
            >
              <Printer /> In phiếu đăng ký
            </a>
            <Link href={`/admin/donors/${donor.id}/edit`} className={buttonVariants({ variant: "outline" })}>
              <Pencil /> Sửa hồ sơ
            </Link>
            <Link href={`/admin/intake/info?donorId=${donor.id}`} className={buttonVariants()}>
              <Plus /> Nhập lượt hiến
            </Link>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6">
          <NextDonationCard date={nextDate} />
          <Card>
            <CardHeader>
              <CardTitle>Thông tin</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-2.5 text-sm">
                {info.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              {donor.medicalHistory && (
                <div className="mt-4 rounded-md bg-muted p-3 text-sm">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">Tiền sử bệnh, dị ứng</p>
                  <p className="whitespace-pre-line">{donor.medicalHistory}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <Card className="content-start lg:col-span-2">
          <CardHeader>
            <CardTitle>Lịch sử hiến máu ({donor.donations.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <DonationList
              donations={donor.donations}
              catalog={catalog}
              gender={donor.gender}
              hrefFor={(d) => `/admin/donations/${d}`}
              showStatus
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
