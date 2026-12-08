import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui";
import { ageFromDob, formatDate } from "@/lib/dates";
import { GENDER_LABEL, bloodLabel } from "@/lib/labels";
import { requireDonor } from "@/lib/session";
import { PasswordForm, ProfileForm } from "./forms";

export const metadata = { title: "Hồ sơ" };

export default async function ProfilePage() {
  const donor = await requireDonor();
  const initial = {
    cccdIssuedPlace: donor.cccdIssuedPlace ?? "",
    phone: donor.phone,
    email: donor.email ?? "",
    address: donor.address ?? "",
    contactAddress: donor.contactAddress ?? "",
    landline: donor.landline ?? "",
    occupation: donor.occupation ?? "",
    workplace: donor.workplace ?? "",
    medicalHistory: donor.medicalHistory ?? "",
  };
  return (
    <>
      <PageHeader title="Hồ sơ của tôi" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Thông tin định danh</CardTitle>
              <CardDescription>Cần sửa các thông tin này, vui lòng liên hệ nhân viên.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-3 text-sm">
                {[
                  ["Họ tên", donor.fullName],
                  ["CCCD", donor.cccd],
                  ["Ngày sinh", `${formatDate(donor.dob)} (${ageFromDob(donor.dob)} tuổi)`],
                  ["Giới tính", GENDER_LABEL[donor.gender]],
                  ["Nhóm máu", bloodLabel(donor.bloodGroup, donor.rh)],
                  ...(donor.certificateNo ? [["Số GCNHMTN", donor.certificateNo]] : []),
                  ...(donor.rareBlood ? [["Nhóm máu hiếm", donor.rareBloodNote || "Có"]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Đổi mật khẩu</CardTitle>
            </CardHeader>
            <CardContent>
              <PasswordForm />
            </CardContent>
          </Card>
        </div>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Liên hệ và thông tin khác</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm initial={initial} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
