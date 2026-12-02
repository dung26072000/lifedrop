-- CreateEnum
CREATE TYPE "DonationAssessment" AS ENUM ('PROCEED', 'DEFER');

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "assessment" "DonationAssessment",
ADD COLUMN     "collectedAt" TIMESTAMP(3),
ADD COLUMN     "collectedVolumeMl" INTEGER,
ADD COLUMN     "collectionNote" TEXT,
ADD COLUMN     "collectorId" TEXT,
ADD COLUMN     "deferReason" TEXT,
ADD COLUMN     "doctorId" TEXT,
ADD COLUMN     "examinerId" TEXT,
ADD COLUMN     "plannedVolumeMl" INTEGER;

-- CreateTable
CREATE TABLE "Doctor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Doctor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Doctor_name_key" ON "Doctor"("name");

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_examinerId_fkey" FOREIGN KEY ("examinerId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_collectorId_fkey" FOREIGN KEY ("collectorId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Bác sĩ mẫu để admin sửa tên
INSERT INTO "Doctor" ("id", "name", "active", "updatedAt") VALUES ('doctor_sample', 'BS. Bác sĩ mẫu', true, CURRENT_TIMESTAMP) ON CONFLICT ("name") DO NOTHING;
