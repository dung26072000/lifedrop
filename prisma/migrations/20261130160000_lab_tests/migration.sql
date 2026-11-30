-- CreateEnum
CREATE TYPE "LabGroup" AS ENUM ('PRE_DONATION', 'HEMATOLOGY', 'SCREENING');

-- CreateEnum
CREATE TYPE "LabResultType" AS ENUM ('NUMERIC', 'QUALITATIVE', 'BOTH');

-- AlterTable
ALTER TABLE "Donation" DROP COLUMN "hbsag",
DROP COLUMN "hcv",
DROP COLUMN "hemoglobin",
DROP COLUMN "hiv",
DROP COLUMN "malaria",
DROP COLUMN "syphilis",
ADD COLUMN     "currentStep" INTEGER NOT NULL DEFAULT 2,
ALTER COLUMN "eligible" DROP NOT NULL,
ALTER COLUMN "eligible" DROP DEFAULT;

-- CreateTable
CREATE TABLE "LabTest" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "group" "LabGroup" NOT NULL,
    "resultType" "LabResultType" NOT NULL,
    "unit" TEXT,
    "refLow" DOUBLE PRECISION,
    "refHigh" DOUBLE PRECISION,
    "refLowFemale" DOUBLE PRECISION,
    "refHighFemale" DOUBLE PRECISION,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DonationLabResult" (
    "id" TEXT NOT NULL,
    "donationId" TEXT NOT NULL,
    "labTestId" TEXT NOT NULL,
    "numericValue" DOUBLE PRECISION,
    "qualitative" "ScreeningResult",
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DonationLabResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LabTest_code_key" ON "LabTest"("code");

-- CreateIndex
CREATE UNIQUE INDEX "DonationLabResult_donationId_labTestId_key" ON "DonationLabResult"("donationId", "labTestId");

-- AddForeignKey
ALTER TABLE "DonationLabResult" ADD CONSTRAINT "DonationLabResult_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonationLabResult" ADD CONSTRAINT "DonationLabResult_labTestId_fkey" FOREIGN KEY ("labTestId") REFERENCES "LabTest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

