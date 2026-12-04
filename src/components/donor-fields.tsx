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
          {/* Form đăng ký chỉ có nhóm identity: nơi cấp bổ sung sau ở Hồ sơ / phiếu đăng ký. */}
          {show.extra && (
            <Field label="Nơi cấp CCCD" htmlFor="cccdIssuedPlace" error={err("cccdIssuedPlace")}>
              <Input id="cccdIssuedPlace" name="cccdIssuedPlace" defaultValue={v("cccdIssuedPlace")} maxLength={200} />
            </Field>
          )}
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
          <div className="grid gap-3 rounded-lg border border-dashed p-3 sm:col-span-2 has-[:checked]:border-primary/50 has-[:checked]:bg-primary/5">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                id="rareBlood"
                name="rareBlood"
                defaultChecked={v("rareBlood") === "on"}
                className="size-4 accent-[var(--primary)]"
              />
              Nhóm máu hiếm / đặc biệt
            </label>
            <Field
              label="Ghi rõ loại hiếm"
              htmlFor="rareBloodNote"
              error={err("rareBloodNote")}
              hint="Ví dụ: Rh−, Bombay, kháng thể bất thường… Chỉ lưu khi đã tích ô ở trên."
            >
              <Input id="rareBloodNote" name="rareBloodNote" defaultValue={v("rareBloodNote")} maxLength={200} />
            </Field>
          </div>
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
          <Field label="Điện thoại bàn" htmlFor="landline" error={err("landline")}>
            <Input id="landline" name="landline" type="tel" defaultValue={v("landline")} aria-invalid={inv("landline")} />
          </Field>
          <Field label="Địa chỉ thường trú" htmlFor="address" error={err("address")} className="sm:col-span-2">
            <Input id="address" name="address" defaultValue={v("address")} />
          </Field>
          <Field
            label="Địa chỉ liên lạc"
            htmlFor="contactAddress"
            error={err("contactAddress")}
            hint="Bỏ trống nếu giống địa chỉ thường trú"
            className="sm:col-span-2"
          >
            <Input id="contactAddress" name="contactAddress" defaultValue={v("contactAddress")} />
          </Field>
        </fieldset>
      )}

      {show.extra && (
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-muted-foreground">Khác</legend>
          {/* Người hiến tự sửa nơi cấp CCCD ở trang Hồ sơ (không có nhóm identity). */}
          {!show.identity && (
            <Field label="Nơi cấp CCCD" htmlFor="cccdIssuedPlace" error={err("cccdIssuedPlace")} className="sm:col-span-2">
              <Input id="cccdIssuedPlace" name="cccdIssuedPlace" defaultValue={v("cccdIssuedPlace")} maxLength={200} />
            </Field>
          )}
          <Field label="Nghề nghiệp" htmlFor="occupation" error={err("occupation")}>
            <Input id="occupation" name="occupation" defaultValue={v("occupation")} />
          </Field>
          <Field label="Cơ quan / Trường, lớp" htmlFor="workplace" error={err("workplace")}>
            <Input id="workplace" name="workplace" defaultValue={v("workplace")} />
          </Field>
          {/* Số GCNHMTN do nhân viên nhập: chỉ có ở form có nhóm máu (form của nhân viên). */}
          {show.blood && (
            <Field label="Số GCNHMTN" htmlFor="certificateNo" error={err("certificateNo")} hint="Số giấy chứng nhận hiến máu tình nguyện">
              <Input id="certificateNo" name="certificateNo" defaultValue={v("certificateNo")} maxLength={50} />
            </Field>
          )}
          <Field label="Tiền sử bệnh, dị ứng" htmlFor="medicalHistory" error={err("medicalHistory")} className="sm:col-span-2">
            <Textarea id="medicalHistory" name="medicalHistory" defaultValue={v("medicalHistory")} />
          </Field>
        </fieldset>
      )}
    </div>
  );
}
