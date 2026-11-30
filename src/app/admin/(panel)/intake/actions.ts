"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { calcNextEligibleDate, parseDateInput } from "@/lib/dates";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { hasNumber, hasQualitative } from "@/lib/labs";
import { canEditDonation } from "@/lib/permissions";
import { requireStaff } from "@/lib/session";
import {
  bloodConfirmSchema,
  clinicalSchema,
  conclusionSchema,
  donationInfoSchema,
  donorProfileSchema,
  labNumberSchema,
  labQualitativeSchema,
} from "@/lib/validators";
import { STEPS, type StepKey } from "./data";

type Intent = "next" | "exit";
const intentOf = (fd: FormData): Intent => (fd.get("intent") === "exit" ? "exit" : "next");

function finish(id: string, step: StepKey, intent: Intent): never {
  revalidatePath("/admin", "layout");
  revalidatePath("/portal", "layout");
  if (intent === "exit") redirect(`/admin/donations/${id}?saved=1`);
  const idx = STEPS.findIndex((s) => s.key === step);
  if (step === "conclusion") redirect(`/admin/donations/${id}?completed=1`);
  redirect(`/admin/intake/${id}/${STEPS[idx + 1].key}`);
}

async function loadEditable(id: string) {
  const staff = await requireStaff();
  const donation = await db.donation.findUnique({ where: { id } });
  if (!donation) return { error: "Không tìm thấy lượt hiến" as const };
  if (!canEditDonation(staff, donation)) {
    return { error: "Lượt hiến đã công bố, chỉ quản trị viên được sửa." as const };
  }
  return { staff, donation };
}

/* ---- Bước 1: tạo nhanh người hiến ---- */

export async function quickCreateDonor(_: FormState, formData: FormData): Promise<FormState> {
  const staff = await requireStaff();
  const parsed = donorProfileSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const d = parsed.data;
  let id: string;
  try {
    const donor = await db.donor.create({
      data: {
        fullName: d.fullName,
        cccd: d.cccd,
        dob: parseDateInput(d.dob),
        gender: d.gender,
        bloodGroup: d.bloodGroup ?? null,
        rh: d.rh ?? null,
        phone: d.phone.replace(/^\+84/, "0"),
        email: d.email ?? null,
        address: d.address ?? null,
        occupation: d.occupation ?? null,
        workplace: d.workplace ?? null,
        medicalHistory: d.medicalHistory ?? null,
        createdByStaffId: staff.id,
      },
    });
    id = donor.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { values: safeValues(formData), errors: { cccd: "CCCD này đã có hồ sơ, hãy tìm lại." } };
    }
    throw e;
  }
  revalidatePath("/admin/donors");
  redirect(`/admin/intake/info?donorId=${id}`);
}

/* ---- Bước 2: thông tin hiến (tạo lượt hiến nếu chưa có) ---- */

export async function saveInfo(
  donationId: string | null,
  donorId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const staff = await requireStaff();
  const parsed = donationInfoSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const type = await db.donationType.findUnique({ where: { id: parsed.data.donationTypeId } });
  if (!type) return { errors: { donationTypeId: "Loại hiến không hợp lệ" }, values: safeValues(formData) };

  const donatedAt = parseDateInput(parsed.data.donatedAt);
  const data = {
    donationTypeId: type.id,
    donatedAt,
    nextEligibleDate: calcNextEligibleDate(donatedAt, type.intervalDays),
    location: parsed.data.location ?? null,
    volumeMl: parsed.data.volumeMl ?? null,
  };

  let id: string;
  if (donationId) {
    const loaded = await loadEditable(donationId);
    if ("error" in loaded) return { message: loaded.error };
    await db.donation.update({ where: { id: donationId }, data: { ...data, updatedById: staff.id } });
    id = donationId;
  } else {
    const donor = await db.donor.findUnique({ where: { id: donorId }, select: { id: true } });
    if (!donor) return { message: "Không tìm thấy người hiến" };
    const created = await db.donation.create({
      data: { ...data, donorId: donor.id, createdById: staff.id, status: "DRAFT", currentStep: 2 },
    });
    id = created.id;
  }
  finish(id, "info", intentOf(formData));
}

/* ---- Bước 3: khám lâm sàng ---- */

export async function saveClinical(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const parsed = clinicalSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const d = parsed.data;
  await db.donation.update({
    where: { id },
    data: {
      weightKg: d.weightKg ?? null,
      bpSystolic: d.bpSystolic ?? null,
      bpDiastolic: d.bpDiastolic ?? null,
      pulse: d.pulse ?? null,
      temperature: d.temperature ?? null,
      generalHealth: d.generalHealth ?? null,
      currentStep: Math.max(loaded.donation.currentStep, 3),
      updatedById: loaded.staff.id,
    },
  });
  finish(id, "clinical", intentOf(formData));
}

/* ---- Bước 4: xét nghiệm ---- */

/**
 * Form gửi lên các trường theo từng xét nghiệm: num_<testId>, qual_<testId>, note_<testId>.
 * Dòng để trống hoàn toàn thì xoá kết quả (nếu có).
 */
export async function saveLabs(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const raw = formToObject(formData);

  const blood = bloodConfirmSchema.safeParse(raw);
  if (!blood.success) return { errors: zodErrors(blood.error), values: safeValues(formData) };

  const tests = await db.labTest.findMany({
    where: { OR: [{ active: true }, { results: { some: { donationId: id } } }] },
  });
  const errors: Record<string, string> = {};
  const rows: { labTestId: string; numericValue: number | null; qualitative: "PENDING" | "NEGATIVE" | "POSITIVE" | null; note: string | null }[] = [];
  for (const t of tests) {
    const num = hasNumber(t) ? labNumberSchema.safeParse(raw[`num_${t.id}`]) : null;
    if (num && !num.success) {
      errors[`num_${t.id}`] = num.error.issues[0].message;
      continue;
    }
    const qual = hasQualitative(t) ? labQualitativeSchema.safeParse(raw[`qual_${t.id}`]) : null;
    const note = (raw[`note_${t.id}`] ?? "").trim().slice(0, 500) || null;
    rows.push({
      labTestId: t.id,
      numericValue: num?.success ? (num.data ?? null) : null,
      qualitative: qual?.success ? (qual.data ?? null) : null,
      note,
    });
  }
  if (Object.keys(errors).length) {
    return { errors, values: safeValues(formData), message: "Có chỉ số không hợp lệ, vui lòng kiểm tra lại." };
  }

  const empty = (r: (typeof rows)[number]) =>
    r.numericValue == null && (r.qualitative == null || r.qualitative === "PENDING") && !r.note;

  await db.$transaction([
    ...rows.map((r) =>
      empty(r)
        ? db.donationLabResult.deleteMany({ where: { donationId: id, labTestId: r.labTestId } })
        : db.donationLabResult.upsert({
            where: { donationId_labTestId: { donationId: id, labTestId: r.labTestId } },
            create: { donationId: id, ...r },
            update: { numericValue: r.numericValue, qualitative: r.qualitative, note: r.note },
          }),
    ),
    db.donation.update({
      where: { id },
      data: {
        confirmedBloodGroup: blood.data.confirmedBloodGroup ?? null,
        confirmedRh: blood.data.confirmedRh ?? null,
        currentStep: Math.max(loaded.donation.currentStep, 4),
        updatedById: loaded.staff.id,
      },
    }),
    // Hồ sơ chưa có nhóm máu thì lấy nhóm máu xác nhận
    ...(blood.data.confirmedBloodGroup
      ? [
          db.donor.updateMany({
            where: { id: loaded.donation.donorId, bloodGroup: null },
            data: { bloodGroup: blood.data.confirmedBloodGroup, rh: blood.data.confirmedRh ?? null },
          }),
        ]
      : []),
  ]);
  finish(id, "labs", intentOf(formData));
}

/* ---- Bước 5: kết luận ---- */

export async function saveConclusion(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const parsed = conclusionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  await db.donation.update({
    where: { id },
    data: {
      eligible: parsed.data.eligible,
      conclusion: parsed.data.conclusion ?? null,
      doctorNote: parsed.data.doctorNote ?? null,
      currentStep: 5,
      updatedById: loaded.staff.id,
    },
  });
  finish(id, "conclusion", intentOf(formData));
}

