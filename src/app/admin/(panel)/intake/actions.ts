"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { calcNextEligibleDate, parseDateInput } from "@/lib/dates";
import { formToObject, safeValues, zodErrors, type FormState } from "@/lib/form";
import { hasNumber, hasQualitative } from "@/lib/labs";
import { canEditDonation } from "@/lib/permissions";
import { parseQuestionnaireForm } from "@/lib/questionnaire";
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
import { LAST_STEP, STEPS, type StepKey } from "./data";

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

/* ---- Kết quả xét nghiệm (dùng chung cho bước 4 và 5) ---- */

type LabGroupKey = "PRE_DONATION" | "HEMATOLOGY" | "SCREENING";

/**
 * Đọc các trường num_<id>, qual_<id>, note_<id> của các xét nghiệm thuộc `groups`
 * và trả về các lệnh lưu. Dòng để trống hoàn toàn thì xoá kết quả (nếu có).
 * Chỉ đụng tới xét nghiệm của các nhóm được hiện ở bước đó.
 */
async function labResultOps(donationId: string, groups: LabGroupKey[], raw: Record<string, string>) {
  const tests = await db.labTest.findMany({
    where: {
      group: { in: groups },
      OR: [{ active: true }, { results: { some: { donationId } } }],
    },
  });
  const errors: Record<string, string> = {};
  const ops: Prisma.PrismaPromise<unknown>[] = [];
  for (const t of tests) {
    const num = hasNumber(t) ? labNumberSchema.safeParse(raw[`num_${t.id}`]) : null;
    if (num && !num.success) {
      errors[`num_${t.id}`] = num.error.issues[0].message;
      continue;
    }
    const parsedQual = hasQualitative(t) ? labQualitativeSchema.safeParse(raw[`qual_${t.id}`]) : null;
    let qualitative = parsedQual?.success ? (parsedQual.data ?? null) : null;
    // "Đã hiến trong 12 tháng" chỉ dành cho xét nghiệm cho phép (vd HBsAg test nhanh)
    if (qualitative === "RECENT_DONOR" && !t.allowRecentDonor) qualitative = null;
    const skipped = qualitative === "RECENT_DONOR";
    const row = {
      numericValue: num?.success && !skipped ? (num.data ?? null) : null,
      qualitative,
      methodImmuno: t.hasMethod && raw[`mi_${t.id}`] === "on",
      methodNat: t.hasMethod && raw[`nat_${t.id}`] === "on",
      note: (raw[`note_${t.id}`] ?? "").trim().slice(0, 500) || null,
    };
    const empty =
      row.numericValue == null &&
      (row.qualitative == null || row.qualitative === "PENDING") &&
      !row.note &&
      !row.methodImmuno &&
      !row.methodNat;
    ops.push(
      empty
        ? db.donationLabResult.deleteMany({ where: { donationId, labTestId: t.id } })
        : db.donationLabResult.upsert({
            where: { donationId_labTestId: { donationId, labTestId: t.id } },
            create: { donationId, labTestId: t.id, ...row },
            update: row,
          }),
    );
  }
  return { errors, ops };
}

/** Bác sĩ chọn trong form: phải có trong danh sách (bác sĩ đã tắt vẫn giữ được nếu lượt đang dùng). */
async function validDoctorIds(ids: (string | undefined)[]) {
  const wanted = ids.filter((x): x is string => !!x);
  if (wanted.length === 0) return new Set<string>();
  const found = await db.doctor.findMany({ where: { id: { in: wanted } }, select: { id: true } });
  return new Set(found.map((d) => d.id));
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
    payment: parsed.data.payment,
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
    // Người hiến đã điền phiếu online (đang chờ) thì gắn luôn vào lượt hiến mới.
    const pending = await db.donorQuestionnaire.findFirst({
      where: { donorId: donor.id, donationId: null },
      orderBy: { updatedAt: "desc" },
    });
    if (pending) await db.donorQuestionnaire.update({ where: { id: pending.id }, data: { donationId: id } });
  }
  finish(id, "info", intentOf(formData));
}

/* ---- Bước 3: phiếu đăng ký ---- */

/**
 * Lưu phiếu đăng ký của lượt hiến. Đã có phiếu gắn với lượt thì sửa phiếu đó;
 * chưa có thì gắn phiếu online đang chờ (nếu form gửi kèm pendingId), hoặc tạo phiếu giấy (PAPER).
 */
export async function saveQuestionnaire(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const donor = await db.donor.findUnique({ where: { id: loaded.donation.donorId }, select: { gender: true } });
  if (!donor) return { message: "Không tìm thấy người hiến" };
  const raw = formToObject(formData);
  const parsed = parseQuestionnaireForm(raw, donor.gender);
  if (!parsed.ok) {
    return {
      errors: parsed.errors,
      values: safeValues(formData),
      message: "Còn câu hỏi chưa chọn Có hoặc Không.",
    };
  }
  const { answers, details } = parsed.data;

  const linked = await db.donorQuestionnaire.findUnique({ where: { donationId: id } });
  const pending =
    !linked && raw.pendingId
      ? await db.donorQuestionnaire.findFirst({
          where: { id: raw.pendingId, donorId: loaded.donation.donorId, donationId: null },
        })
      : null;
  const target = linked ?? pending;
  await db.$transaction([
    target
      ? db.donorQuestionnaire.update({ where: { id: target.id }, data: { answers, details, donationId: id } })
      : db.donorQuestionnaire.create({
          data: {
            donorId: loaded.donation.donorId,
            donationId: id,
            source: "PAPER",
            answers,
            details,
            createdById: loaded.staff.id,
          },
        }),
    db.donation.update({
      where: { id },
      data: { currentStep: Math.max(loaded.donation.currentStep, 3), updatedById: loaded.staff.id },
    }),
  ]);
  finish(id, "questionnaire", intentOf(formData));
}

/* ---- Bước 4: khám lâm sàng ---- */

export async function saveClinical(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const raw = formToObject(formData);
  const parsed = clinicalSchema.safeParse(raw);
  const labs = await labResultOps(id, ["PRE_DONATION"], raw);
  if (!parsed.success || Object.keys(labs.errors).length) {
    return {
      errors: { ...(parsed.success ? {} : zodErrors(parsed.error)), ...labs.errors },
      values: safeValues(formData),
      message: "Có ô chưa hợp lệ, vui lòng kiểm tra lại.",
    };
  }
  const d = parsed.data;
  const doctors = await validDoctorIds([d.examinerId, d.collectorId, d.hbTesterId, d.hbvTesterId]);
  const doc = (x: string | undefined) => (x && doctors.has(x) ? x : null);
  const defer = d.decision === "DEFER";
  await db.$transaction([
    ...labs.ops,
    db.donation.update({
      where: { id },
      data: {
        weightKg: d.weightKg ?? null,
        bpSystolic: d.bpSystolic ?? null,
        bpDiastolic: d.bpDiastolic ?? null,
        pulse: d.pulse ?? null,
        temperature: d.temperature ?? null,
        generalHealth: d.generalHealth ?? null,
        assessment: d.decision ? (defer ? "DEFER" : "PROCEED") : null,
        plannedVolumeMl: d.decision && !defer ? Number(d.decision) : null,
        deferReason: defer ? (d.deferReason ?? null) : null,
        examinerId: doc(d.examinerId),
        hbTesterId: doc(d.hbTesterId),
        hbvTesterId: doc(d.hbvTesterId),
        volumeMl: d.volumeMl ?? null,
        reaction: d.reaction ?? null,
        collectorId: doc(d.collectorId),
        currentStep: Math.max(loaded.donation.currentStep, 4),
        updatedById: loaded.staff.id,
      },
    }),
  ]);
  finish(id, "clinical", intentOf(formData));
}

/* ---- Bước 5: xét nghiệm ---- */

/** Nhóm máu xác nhận + xét nghiệm Huyết học và Sàng lọc (nhóm Trước hiến nhập ở bước 4). */
export async function saveLabs(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const raw = formToObject(formData);

  const blood = bloodConfirmSchema.safeParse(raw);
  if (!blood.success) return { errors: zodErrors(blood.error), values: safeValues(formData) };

  const labs = await labResultOps(id, ["HEMATOLOGY", "SCREENING"], raw);
  if (Object.keys(labs.errors).length) {
    return { errors: labs.errors, values: safeValues(formData), message: "Có chỉ số không hợp lệ, vui lòng kiểm tra lại." };
  }

  const copier = await validDoctorIds([blood.data.resultCopierId]);
  await db.$transaction([
    ...labs.ops,
    db.donation.update({
      where: { id },
      data: {
        confirmedBloodGroup: blood.data.confirmedBloodGroup ?? null,
        confirmedRh: blood.data.confirmedRh ?? null,
        resultCopierId: blood.data.resultCopierId && copier.has(blood.data.resultCopierId) ? blood.data.resultCopierId : null,
        // Người nhập máy tính = tài khoản lưu bước này
        labsEnteredById: loaded.staff.id,
        currentStep: Math.max(loaded.donation.currentStep, 5),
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

/* ---- Bước 6: kết luận ---- */

export async function saveConclusion(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const loaded = await loadEditable(id);
  if ("error" in loaded) return { message: loaded.error };
  const parsed = conclusionSchema.safeParse(formToObject(formData));
  if (!parsed.success) return { errors: zodErrors(parsed.error), values: safeValues(formData) };
  const doctors = await validDoctorIds([parsed.data.doctorId]);
  if (!doctors.has(parsed.data.doctorId)) {
    return { errors: { doctorId: "Chọn bác sĩ kết luận" }, values: safeValues(formData) };
  }
  await db.donation.update({
    where: { id },
    data: {
      eligible: parsed.data.eligible,
      conclusion: parsed.data.conclusion ?? null,
      doctorNote: parsed.data.doctorNote ?? null,
      doctorId: parsed.data.doctorId,
      currentStep: LAST_STEP,
      // Mốc tính 2 tiếng tự động duyệt (lưu lại thì tính lại)
      concludedAt: new Date(),
      updatedById: loaded.staff.id,
    },
  });
  finish(id, "conclusion", intentOf(formData));
}

