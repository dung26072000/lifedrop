-- CreateEnum
CREATE TYPE "DonationPayment" AS ENUM ('VOLUNTARY', 'PAID');

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "payment" "DonationPayment" NOT NULL DEFAULT 'VOLUNTARY';

-- CreateIndex
CREATE INDEX "Donation_donatedAt_idx" ON "Donation"("donatedAt");

