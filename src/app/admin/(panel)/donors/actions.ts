"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { parseDateInput } from "@/lib/dates";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { requireStaff } from "@/lib/session";
import { donorProfileSchema, type DonorProfileInput } from "@/lib/validators";

function toData(d: DonorProfileInput) {
  return {
    fullName: d.fullName,
    cccd: d.cccd,
    cccdIssuedPlace: d.cccdIssuedPlace ?? null,
    dob: parseDateInput(d.dob),
    gender: d.gender,
    bloodGroup: d.bloodGroup ?? null,
    rh: d.rh ?? null,
    phone: d.phone.replace(/^\+84/, "0"),
    email: d.email ?? null,
    address: d.address ?? null,
    contactAddress: d.contactAddress ?? null,
    landline: d.landline ?? null,
    certificateNo: d.certificateNo ?? null,
    occupation: d.occupation ?? null,
    workplace: d.workplace ?? null,
    medicalHistory: d.medicalHistory ?? null,
    rareBlood: d.rareBlood,
    rareBloodNote: d.rareBlood ? (d.rareBloodNote ?? null) : null,
  };
}

function isUniqueViolation(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

export async function createDonor(_: FormState, formData: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const parsed = donorProfileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };

  let id: string;
  try {
    const donor = await db.donor.create({ data: { ...toData(parsed.data), createdByStaffId: staff.id } });
    id = donor.id;
  } catch (e) {
    if (isUniqueViolation(e)) {
      const existing = await db.donor.findUnique({ where: { cccd: parsed.data.cccd }, select: { id: true } });
      return {
        values: safeValues(formData),
        errors: { cccd: "CCCD này đã có hồ sơ" },
        message: existing ? `existing:${existing.id}` : undefined,
      };
    }
    throw e;
  }
  revalidatePath("/admin/donors");
  redirect(`/admin/donors/${id}?created=1`);
}

export async function updateDonor(id: string, _: FormState, formData: FormData): Promise<FormState> {
  await requireStaff();
  const parsed = donorProfileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  try {
    await db.donor.update({ where: { id }, data: toData(parsed.data) });
  } catch (e) {
    if (isUniqueViolation(e)) return { values: safeValues(formData), errors: { cccd: "CCCD này đã thuộc hồ sơ khác" } };
    throw e;
  }
  revalidatePath(`/admin/donors/${id}`);
  redirect(`/admin/donors/${id}?saved=1`);
}
