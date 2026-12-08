import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME ?? "Quản trị viên";
  if (!email || !password) throw new Error("Thiếu SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD trong .env");

  await prisma.staffUser.upsert({
    where: { email: email.toLowerCase() },
    update: {},
    create: {
      email: email.toLowerCase(),
      name,
      role: "ADMIN",
      passwordHash: await bcrypt.hash(password, 10),
    },
  });

  for (const t of [
    { name: "Máu toàn phần", intervalDays: 120 },
    { name: "Tiểu cầu", intervalDays: 21 },
  ]) {
    await prisma.donationType.upsert({ where: { name: t.name }, update: {}, create: t });
  }
  // Danh mục xét nghiệm mặc định theo phiếu BM01 (admin chỉnh được trong trang Xét nghiệm).
  // Các xét nghiệm không có trên phiếu được tạo sẵn nhưng tắt.
  const tests = [
    { code: "HB", name: "Hemoglobin (Hb)", group: "PRE_DONATION", resultType: "NUMERIC", unit: "g/L", refLow: 130, refLowFemale: 120 },
    { code: "PLT", name: "Tiểu cầu (PLT)", group: "PRE_DONATION", resultType: "NUMERIC", unit: "G/L", refLow: 150, refHigh: 450 },
    { code: "HBSAG_RAPID", name: "HBsAg test nhanh", group: "PRE_DONATION", resultType: "QUALITATIVE", allowRecentDonor: true },
    { code: "RBC", name: "Hồng cầu (RBC)", group: "HEMATOLOGY", resultType: "NUMERIC", unit: "T/L", refLow: 3.8, refHigh: 5.8, active: false },
    { code: "WBC", name: "Bạch cầu (WBC)", group: "HEMATOLOGY", resultType: "NUMERIC", unit: "G/L", refLow: 4, refHigh: 10, active: false },
    { code: "HCT", name: "Hematocrit (Hct)", group: "HEMATOLOGY", resultType: "NUMERIC", unit: "%", refLow: 36, refHigh: 50, active: false },
    { code: "HIV", name: "HIV Ag/Ab", group: "SCREENING", resultType: "BOTH", unit: "S/CO", refHigh: 0.99, hasMethod: true },
    { code: "HBSAG", name: "HBsAg", group: "SCREENING", resultType: "BOTH", unit: "S/CO", refHigh: 0.99, hasMethod: true },
    { code: "HCV", name: "Anti-HCV", group: "SCREENING", resultType: "BOTH", unit: "S/CO", refHigh: 0.99, hasMethod: true },
    { code: "SYPHILIS", name: "Giang mai (TPHA)", group: "SCREENING", resultType: "BOTH", unit: "S/CO", refHigh: 0.99 },
    { code: "MALARIA", name: "Sốt rét", group: "SCREENING", resultType: "QUALITATIVE" },
    { code: "NAT", name: "NAT (HIV/HBV/HCV)", group: "SCREENING", resultType: "QUALITATIVE", active: false },
    { code: "ANTIBODY", name: "Kháng thể bất thường", group: "SCREENING", resultType: "QUALITATIVE", active: false },
  ] as const;
  for (const [i, t] of tests.entries()) {
    await prisma.labTest.upsert({ where: { code: t.code }, update: {}, create: { ...t, sortOrder: (i + 1) * 10 } });
  }

  console.log(`Seed xong. Admin: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
