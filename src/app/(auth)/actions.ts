"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { parseDateInput, toDateInput } from "@/lib/dates";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { sendMail } from "@/lib/mail";
import { cccdSchema, registerSchema, resetPasswordSchema } from "@/lib/validators";

export async function donorLogin(_: FormState, formData: FormData): Promise<FormState> {
  try {
    await signIn("donor", {
      cccd: formData.get("cccd"),
      password: formData.get("password"),
      redirectTo: "/portal",
    });
    return {};
  } catch (e) {
    if (e instanceof AuthError) return { message: "CCCD hoặc mật khẩu không đúng" };
    throw e;
  }
}

export async function staffLogin(_: FormState, formData: FormData): Promise<FormState> {
  try {
    await signIn("staff", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/admin",
    });
    return {};
  } catch (e) {
    if (e instanceof AuthError) return { message: "Email hoặc mật khẩu không đúng, hoặc tài khoản đã bị khoá" };
    throw e;
  }
}

export async function logout(to: "/login" | "/admin/login") {
  await signOut({ redirectTo: to });
}

const normalizePhone = (p: string) => p.replace(/^\+84/, "0");

/**
 * Đăng ký tài khoản người hiến.
 * - CCCD chưa có: tạo hồ sơ mới.
 * - CCCD đã có (nhân viên tạo) nhưng chưa có mật khẩu: phải khớp SĐT và ngày sinh mới được liên kết.
 * - CCCD đã có tài khoản: báo lỗi.
 */
export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, confirmPassword, dob, phone, ...rest } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await db.donor.findUnique({ where: { cccd: rest.cccd } });
  if (existing) {
    if (existing.passwordHash) {
      return { values: safeValues(formData), errors: { cccd: "CCCD này đã có tài khoản. Hãy đăng nhập hoặc dùng Quên mật khẩu." } };
    }
    const matches =
      normalizePhone(existing.phone) === normalizePhone(phone) && toDateInput(existing.dob) === dob;
    if (!matches) {
      return {
        values: safeValues(formData),
        message:
          "CCCD này đã có hồ sơ tại cơ sở nhưng số điện thoại hoặc ngày sinh không khớp. Vui lòng kiểm tra lại hoặc liên hệ nhân viên.",
      };
    }
    // Liên kết: chỉ đặt mật khẩu và bổ sung các trường đang trống; không ghi đè dữ liệu nhân viên đã nhập.
    await db.donor.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        email: existing.email ?? rest.email,
        address: existing.address ?? rest.address,
        occupation: existing.occupation ?? rest.occupation,
        workplace: existing.workplace ?? rest.workplace,
        medicalHistory: existing.medicalHistory ?? rest.medicalHistory,
      },
    });
  } else {
    await db.donor.create({
      data: { ...rest, phone: normalizePhone(phone), dob: parseDateInput(dob), passwordHash },
    });
  }

  redirect("/login?registered=1");
}

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const cccd = cccdSchema.safeParse(formData.get("cccd"));
  if (!cccd.success) return { errors: { cccd: cccd.error.issues[0].message } };

  // Luôn trả về cùng một thông báo để không lộ CCCD nào có tài khoản.
  const done: FormState = {
    ok: true,
    message:
      "Nếu CCCD có tài khoản và đã đăng ký email, chúng tôi đã gửi link đặt lại mật khẩu. Link có hiệu lực 30 phút.",
  };

  const donor = await db.donor.findUnique({ where: { cccd: cccd.data } });
  if (!donor?.passwordHash || !donor.email) return done;

  const token = crypto.randomBytes(32).toString("base64url");
  await db.passwordResetToken.create({
    data: {
      donorId: donor.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    },
  });
  const link = `${process.env.APP_URL ?? "http://localhost:3100"}/reset-password/${token}`;
  await sendMail(
    donor.email,
    "Đặt lại mật khẩu LifeDrop",
    `<p>Xin chào ${donor.fullName},</p><p>Bấm vào link sau để đặt lại mật khẩu (hiệu lực 30 phút):</p><p><a href="${link}">${link}</a></p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`,
    `Xin chào ${donor.fullName},\nĐặt lại mật khẩu tại: ${link}\nLink có hiệu lực 30 phút.`,
  );
  return done;
}

export async function resetPassword(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };

  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { message: "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu lại." };
  }

  await db.$transaction([
    db.donor.update({
      where: { id: record.donorId },
      data: { passwordHash: await bcrypt.hash(parsed.data.password, 10) },
    }),
    db.passwordResetToken.updateMany({
      where: { donorId: record.donorId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);
  redirect("/login?reset=1");
}
