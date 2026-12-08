-- AlterEnum
ALTER TYPE "ScreeningResult" ADD VALUE 'RECENT_DONOR';

-- AlterTable
ALTER TABLE "Donation" ADD COLUMN     "autoPublished" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "concludedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "DonationLabResult" ADD COLUMN     "methodImmuno" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "methodNat" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "LabTest" ADD COLUMN     "allowRecentDonor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasMethod" BOOLEAN NOT NULL DEFAULT false;

-- Cột phương pháp cho HBV/HCV/HIV sau hiến; "Đã hiến trong 12 tháng" cho HBsAg test nhanh
UPDATE "LabTest" SET "hasMethod" = true WHERE "code" IN ('HBSAG', 'HCV', 'HIV');
UPDATE "LabTest" SET "allowRecentDonor" = true WHERE "code" = 'HBSAG_RAPID';

-- Lượt đã nhập xong bước 6: lấy lần sửa gần nhất làm mốc tự động duyệt
UPDATE "Donation" SET "concludedAt" = "updatedAt" WHERE "currentStep" >= 6;
