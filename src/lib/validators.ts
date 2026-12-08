import { z } from "zod";

const emptyToUndef = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const optText = z.preprocess(emptyToUndef, z.string().trim().max(2000).optional());
const optId = z.preprocess(emptyToUndef, z.string().max(50).optional());
const optInt = (min: number, max: number, label: string) =>
  z.preprocess(
    emptyToUndef,
    z.coerce
      .number({ invalid_type_error: `${label} phải là số` })
      .int(`${label} phải là số nguyên`)
      .min(min, `${label} tối thiểu ${min}`)
      .max(max, `${label} tối đa ${max}`)
      .optional(),
  );
const optFloat = (min: number, max: number, label: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? emptyToUndef(v.replace(",", ".")) : v),
    z.coerce
      .number({ invalid_type_error: `${label} phải là số` })
      .min(min, `${label} tối thiểu ${min}`)
      .max(max, `${label} tối đa ${max}`)
      .optional(),
  );

export const cccdSchema = z
  .string()
  .trim()
  .regex(/^\d{12}$/, "CCCD phải gồm đúng 12 chữ số");

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(0|\+84)\d{9,10}$/, "Số điện thoại không hợp lệ");

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ");

export const passwordSchema = z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100);

const bloodGroup = z.preprocess(emptyToUndef, z.enum(["A", "B", "AB", "O"]).optional());
const rh = z.preprocess(emptyToUndef, z.enum(["POSITIVE", "NEGATIVE"]).optional());
const screening = z.enum(["PENDING", "NEGATIVE", "POSITIVE", "RECENT_DONOR"]);

export const donorProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Nhập họ tên").max(100),
  cccd: cccdSchema,
  cccdIssuedPlace: z.preprocess(emptyToUndef, z.string().trim().max(200, "Tối đa 200 ký tự").optional()),
  dob: dateSchema.refine((v) => {
    const y = Number(v.slice(0, 4));
    return y > 1900 && new Date(v) < new Date();
  }, "Ngày sinh không hợp lệ"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], { errorMap: () => ({ message: "Chọn giới tính" }) }),
  bloodGroup,
  rh,
  phone: phoneSchema,
  email: z.preprocess(emptyToUndef, z.string().trim().email("Email không hợp lệ").optional()),
  address: optText,
  contactAddress: optText,
  landline: z.preprocess(
    emptyToUndef,
    z.string().trim().regex(/^[0-9 .()+-]{6,20}$/, "Số điện thoại bàn không hợp lệ").optional(),
  ),
  certificateNo: z.preprocess(emptyToUndef, z.string().trim().max(50, "Tối đa 50 ký tự").optional()),
  occupation: optText,
  workplace: optText,
  medicalHistory: optText,
  rareBlood: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
  rareBloodNote: z.preprocess(emptyToUndef, z.string().trim().max(200, "Tối đa 200 ký tự").optional()),
});
export type DonorProfileInput = z.infer<typeof donorProfileSchema>;

/** Phần hồ sơ người hiến tự sửa được (không đổi CCCD, ngày sinh, nhóm máu). */
export const donorSelfEditSchema = donorProfileSchema.pick({
  cccdIssuedPlace: true,
  phone: true,
  email: true,
  address: true,
  contactAddress: true,
  landline: true,
  occupation: true,
  workplace: true,
  medicalHistory: true,
});

/** Đăng ký tài khoản người hiến: chỉ các ô cơ bản; phần còn lại bổ sung sau ở Hồ sơ / phiếu đăng ký. */
export const registerSchema = donorProfileSchema
  .pick({ fullName: true, cccd: true, dob: true, gender: true, phone: true, email: true })
  .extend({
    address: z.string().trim().min(1, "Nhập địa chỉ").max(2000),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Nhập mật khẩu hiện tại"),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });

/* ---- Các bước nhập lượt hiến ---- */

/** Ngày hôm nay theo giờ máy chủ (yyyy-mm-dd), tránh lệch ngày do UTC. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const donationInfoSchema = z.object({
  donationTypeId: z.string().min(1, "Chọn loại hiến"),
  donatedAt: dateSchema.refine(
    (v) => v <= localToday(),
    "Ngày hiến không được ở tương lai",
  ),
  location: optText,
  payment: z.enum(["VOLUNTARY", "PAID"], { message: "Chọn hình thức hiến" }),
});

export const clinicalSchema = z
  .object({
    weightKg: optFloat(30, 250, "Cân nặng"),
    bpSystolic: optInt(50, 250, "Huyết áp tâm thu"),
    bpDiastolic: optInt(30, 150, "Huyết áp tâm trương"),
    pulse: optInt(30, 200, "Mạch"),
    temperature: optFloat(34, 42, "Nhiệt độ"),
    generalHealth: optText,
    // Kết luận khám: hiến được 350 ml / 250 ml, hoặc ngừng hiến
    decision: z.preprocess(emptyToUndef, z.enum(["350", "250", "DEFER"]).optional()),
    deferReason: optText,
    examinerId: optId,
    // Người làm xét nghiệm trước hiến
    hbTesterId: optId,
    hbvTesterId: optId,
    // Lấy máu (ngày = ngày hiến ở bước 2)
    volumeMl: optInt(10, 1000, "Lượng máu"),
    reaction: optText,
    collectorId: optId,
  })
  .refine((d) => !(d.bpSystolic && d.bpDiastolic && d.bpDiastolic >= d.bpSystolic), {
    path: ["bpDiastolic"],
    message: "Huyết áp tâm trương phải nhỏ hơn tâm thu",
  })
  .refine((d) => d.decision !== "DEFER" || !!d.deferReason, {
    path: ["deferReason"],
    message: "Ghi lí do ngừng hiến máu",
  });

export const bloodConfirmSchema = z.object({ confirmedBloodGroup: bloodGroup, confirmedRh: rh, resultCopierId: optId });

/** Một ô chỉ số xét nghiệm: rỗng = chưa nhập; chấp nhận dấu phẩy thập phân. */
export const labNumberSchema = z.preprocess(
  (v) => (typeof v === "string" ? emptyToUndef(v.replace(",", ".")) : v),
  z.coerce.number({ invalid_type_error: "Phải là số" }).min(0, "Không được âm").max(1e7).optional(),
);
export const labQualitativeSchema = z.preprocess(emptyToUndef, screening.optional());

export const conclusionSchema = z.object({
  eligible: z.preprocess(emptyToUndef, z.enum(["true", "false"], { errorMap: () => ({ message: "Chọn kết luận" }) })).transform((v) => v === "true"),
  conclusion: optText,
  doctorNote: optText,
  doctorId: z.string({ required_error: "Chọn bác sĩ kết luận" }).min(1, "Chọn bác sĩ kết luận"),
});

/* ---- Danh mục xét nghiệm ---- */

const optRef = z.preprocess(
  (v) => (typeof v === "string" ? emptyToUndef(v.replace(",", ".")) : v),
  z.coerce.number({ invalid_type_error: "Phải là số" }).optional(),
);

export const labTestSchema = z
  .object({
    name: z.string().trim().min(2, "Nhập tên xét nghiệm").max(100),
    group: z.enum(["PRE_DONATION", "HEMATOLOGY", "SCREENING"]),
    resultType: z.enum(["NUMERIC", "QUALITATIVE", "BOTH"]),
    unit: z.preprocess(emptyToUndef, z.string().trim().max(30).optional()),
    refLow: optRef,
    refHigh: optRef,
    refLowFemale: optRef,
    refHighFemale: optRef,
    sortOrder: z.coerce.number({ invalid_type_error: "Phải là số" }).int().default(0),
    active: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
    hasMethod: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
    allowRecentDonor: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  })
  .refine((d) => !(d.refLow != null && d.refHigh != null && d.refLow > d.refHigh), {
    path: ["refHigh"],
    message: "Giá trị trên phải ≥ giá trị dưới",
  })
  .refine((d) => !(d.refLowFemale != null && d.refHighFemale != null && d.refLowFemale > d.refHighFemale), {
    path: ["refHighFemale"],
    message: "Giá trị trên phải ≥ giá trị dưới",
  });

export const donationTypeSchema = z.object({
  name: z.string().trim().min(2, "Nhập tên loại hiến").max(100),
  intervalDays: z.coerce
    .number({ invalid_type_error: "Số ngày phải là số" })
    .int("Số ngày phải là số nguyên")
    .min(1, "Tối thiểu 1 ngày")
    .max(3650, "Tối đa 3650 ngày"),
  active: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export const doctorSchema = z.object({
  name: z.string().trim().min(2, "Nhập họ tên bác sĩ").max(100, "Tối đa 100 ký tự"),
  active: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export const staffSchema = z.object({
  name: z.string().trim().min(2, "Nhập họ tên").max(100),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  role: z.enum(["ADMIN", "STAFF"]),
  password: passwordSchema,
});
