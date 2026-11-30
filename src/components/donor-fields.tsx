import { Field, Input, Select, Textarea } from "@/components/ui";
import { BLOOD_GROUPS } from "@/lib/labels";

type Values = Record<string, string | undefined>;

/**
 * Các trường hồ sơ người hiến, dùng chung cho đăng ký, admin nhập và trang cá nhân.
 * `show` chọn những nhóm trường được hiển thị.
 */
export function DonorFields({
  values = {},
  errors = {},
  show = { identity: true, blood: true, contact: true, extra: true },
  lockIdentity = false,
}: {
  values?: Values;
  errors?: Record<string, string>;
  show?: { identity?: boolean; blood?: boolean; contact?: boolean; extra?: boolean };
  lockIdentity?: boolean;
}) {
  const v = (k: string) => values[k] ?? "";
  const err = (k: string) => errors[k];
  const inv = (k: string) => (errors[k] ? true : undefined);

  return (
    <div className="grid gap-6">
      {show.identity && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-muted-foreground">Thông tin cá nhân</legend>
          <Field label="Họ và tên" htmlFor="fullName" error={err("fullName")} required className="sm:col-span-2">
            <Input id="fullName" name="fullName" defaultValue={v("fullName")} aria-invalid={inv("fullName")} required />
          </Field>
          <Field label="Số CCCD" htmlFor="cccd" error={err("cccd")} required hint="12 chữ số">
            <Input
              id="cccd"
              name="cccd"
              inputMode="numeric"
              maxLength={12}
              defaultValue={v("cccd")}
              readOnly={lockIdentity}
              aria-invalid={inv("cccd")}
              required
            />
          </Field>
          <Field label="Ngày sinh" htmlFor="dob" error={err("dob")} required>
            <Input id="dob" name="dob" type="date" defaultValue={v("dob")} aria-invalid={inv("dob")} required />
          </Field>
          <Field label="Giới tính" htmlFor="gender" error={err("gender")} required>
            <Select id="gender" name="gender" defaultValue={v("gender")} aria-invalid={inv("gender")} required>
              <option value="">Chọn…</option>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
              <option value="OTHER">Khác</option>
            </Select>
          </Field>
        </fieldset>
      )}

      {show.blood && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-muted-foreground">Nhóm máu</legend>
          <Field label="Nhóm máu ABO" htmlFor="bloodGroup" error={err("bloodGroup")}>
            <Select id="bloodGroup" name="bloodGroup" defaultValue={v("bloodGroup")}>
              <option value="">Chưa xác định</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Rh" htmlFor="rh" error={err("rh")}>
            <Select id="rh" name="rh" defaultValue={v("rh")}>
              <option value="">Chưa xác định</option>
              <option value="POSITIVE">Rh+ (dương)</option>
              <option value="NEGATIVE">Rh− (âm)</option>
            </Select>
          </Field>
        </fieldset>
      )}

      {show.contact && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-muted-foreground">Liên hệ</legend>
          <Field label="Số điện thoại" htmlFor="phone" error={err("phone")} required>
            <Input id="phone" name="phone" type="tel" defaultValue={v("phone")} aria-invalid={inv("phone")} required />
          </Field>
          <Field label="Email" htmlFor="email" error={err("email")} hint="Dùng để lấy lại mật khẩu">
            <Input id="email" name="email" type="email" defaultValue={v("email")} aria-invalid={inv("email")} />
          </Field>
          <Field label="Địa chỉ" htmlFor="address" error={err("address")} className="sm:col-span-2">
            <Input id="address" name="address" defaultValue={v("address")} />
          </Field>
        </fieldset>
      )}

      {show.extra && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-muted-foreground">Khác</legend>
          <Field label="Nghề nghiệp" htmlFor="occupation" error={err("occupation")}>
            <Input id="occupation" name="occupation" defaultValue={v("occupation")} />
          </Field>
          <Field label="Đơn vị / Trường" htmlFor="workplace" error={err("workplace")}>
            <Input id="workplace" name="workplace" defaultValue={v("workplace")} />
          </Field>
          <Field label="Tiền sử bệnh, dị ứng" htmlFor="medicalHistory" error={err("medicalHistory")} className="sm:col-span-2">
            <Textarea id="medicalHistory" name="medicalHistory" defaultValue={v("medicalHistory")} />
          </Field>
        </fieldset>
      )}
    </div>
  );
}
