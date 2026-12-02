-- CreateEnum
CREATE TYPE "QuestionnaireSource" AS ENUM ('ONLINE', 'PAPER');

-- AlterTable
ALTER TABLE "Donor" ADD COLUMN     "certificateNo" TEXT,
ADD COLUMN     "contactAddress" TEXT,
ADD COLUMN     "landline" TEXT;

-- CreateTable
CREATE TABLE "DonorQuestionnaire" (
    "id" TEXT NOT NULL,
    "donorId" TEXT NOT NULL,
    "donationId" TEXT,
    "source" "QuestionnaireSource" NOT NULL,
    "answers" JSONB NOT NULL,
    "details" JSONB NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DonorQuestionnaire_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DonorQuestionnaire_donationId_key" ON "DonorQuestionnaire"("donationId");

-- CreateIndex
CREATE INDEX "DonorQuestionnaire_donorId_donationId_idx" ON "DonorQuestionnaire"("donorId", "donationId");

-- AddForeignKey
ALTER TABLE "DonorQuestionnaire" ADD CONSTRAINT "DonorQuestionnaire_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "Donor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonorQuestionnaire" ADD CONSTRAINT "DonorQuestionnaire_donationId_fkey" FOREIGN KEY ("donationId") REFERENCES "Donation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DonorQuestionnaire" ADD CONSTRAINT "DonorQuestionnaire_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Thêm bước "Phiếu đăng ký" (bước 3): dời số bước đã hoàn thành của lượt cũ
UPDATE "Donation" SET "currentStep" = "currentStep" + 1 WHERE "currentStep" >= 3;
