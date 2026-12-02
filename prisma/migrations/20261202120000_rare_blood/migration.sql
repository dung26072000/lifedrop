-- AlterTable
ALTER TABLE "Donor" ADD COLUMN     "rareBlood" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rareBloodNote" TEXT;

-- CreateIndex
CREATE INDEX "Donor_rareBlood_idx" ON "Donor"("rareBlood");

