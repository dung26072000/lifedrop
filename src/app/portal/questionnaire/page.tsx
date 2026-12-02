import { Alert, Card, CardContent, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { ageFromDob, formatDate, formatDateTime } from "@/lib/dates";
import { GENDER_LABEL, bloodLabel } from "@/lib/labels";
import { FORM_HEADER, questionnaireFormValues, readQuestionnaire } from "@/lib/questionnaire";
import { requireDonor } from "@/lib/session";
import { MyQuestionnaireForm } from "./form";

export const metadata = { title: "Phiếu đăng ký hiến máu" };

export default async function MyQuestionnairePage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const donor = await requireDonor();
  const sp = await searchParams;
  // Phiếu đang chờ: đã điền nhưng chưa được nhân viên gắn vào lượt hiến.
  const pending = await db.donorQuestionnaire.findFirst({
    where: { donorId: donor.id, donationId: null },
    orderBy: { updatedAt: "desc" },
  });
  const initial = {
    phone: donor.phone,
    email: donor.email ?? "",
    address: donor.address ?? "",
    contactAddress: donor.contactAddress ?? "",
    landline: donor.landline ?? "",
    occupation: donor.occupation ?? "",
    workplace: donor.workplace ?? "",
    ...questionnaireFormValues(pending ? readQuestionnaire(pending) : null),
  };

  return (
    <>
      <PageHeader
        title="Phiếu đăng ký hiến máu"
        description="Điền phiếu này trước mỗi lần đi hiến máu. Khi đến nơi hiến, nhân viên sẽ mở phiếu của bạn, không cần viết tay lại."
      />
      {sp.sent && (
        <Alert variant="success" className="mb-4">
          Đã gửi phiếu đăng ký. Bạn có thể sửa phiếu cho tới khi nhân viên tiếp nhận lúc bạn đến hiến máu.
        </Alert>
      )}
      {pending && !sp.sent && (
        <Alert className="mb-4">
          Bạn đã điền phiếu lúc {formatDateTime(pending.updatedAt)}, đang chờ đi hiến. Sửa bên dưới nếu có thay đổi.
        </Alert>
      )}

      <Card className="mb-6">
        <CardContent className="grid gap-x-6 gap-y-2 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-2 lg:col-span-3">
            {FORM_HEADER.unit}
          </p>
          {[
            ["Họ tên", donor.fullName],
            ["CCCD", donor.cccd],
            ["Sinh ngày", `${formatDate(donor.dob)} (${ageFromDob(donor.dob)} tuổi)`],
            ["Giới tính", GENDER_LABEL[donor.gender]],
            ["Nhóm máu", bloodLabel(donor.bloodGroup, donor.rh)],
            ...(donor.certificateNo ? [["Số GCNHMTN", donor.certificateNo]] : []),
          ].map(([k, v]) => (
            <p key={k}>
              <span className="text-muted-foreground">{k}:</span> <span className="font-medium">{v}</span>
            </p>
          ))}
          <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-3">
            Thông tin sai? Vui lòng báo nhân viên khi đến hiến máu.
          </p>
        </CardContent>
      </Card>

      <MyQuestionnaireForm gender={donor.gender} initial={initial} editing={!!pending} />
    </>
  );
}
