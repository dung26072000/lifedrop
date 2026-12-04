-- Phiếu đăng ký theo mẫu BM01 QTKT-HH (BV Đa khoa Bắc Ninh số 1)

-- Gộp lượng máu: chỉ còn volumeMl (nhập ở mục Lấy máu); ngày lấy máu = donatedAt
UPDATE "Donation" SET "volumeMl" = COALESCE("collectedVolumeMl", "volumeMl");

-- "Theo dõi quá trình tiếp nhận máu" -> "Phản ứng"
ALTER TABLE "Donation" RENAME COLUMN "collectionNote" TO "reaction";

ALTER TABLE "Donation" DROP COLUMN "collectedAt",
DROP COLUMN "collectedVolumeMl",
ADD COLUMN     "hbTesterId" TEXT,
ADD COLUMN     "hbvTesterId" TEXT,
ADD COLUMN     "labsEnteredById" TEXT,
ADD COLUMN     "resultCopierId" TEXT;

ALTER TABLE "Donor" ADD COLUMN     "cccdIssuedPlace" TEXT;

ALTER TABLE "Donation" ADD CONSTRAINT "Donation_hbTesterId_fkey" FOREIGN KEY ("hbTesterId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_hbvTesterId_fkey" FOREIGN KEY ("hbvTesterId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_resultCopierId_fkey" FOREIGN KEY ("resultCopierId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_labsEnteredById_fkey" FOREIGN KEY ("labsEnteredById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Bộ câu hỏi đổi hoàn toàn: xoá phiếu theo mẫu cũ
DELETE FROM "DonorQuestionnaire";

-- Danh mục xét nghiệm theo phiếu: PLT làm trước hiến; tắt các XN không có trên phiếu (admin bật lại được)
UPDATE "LabTest" SET "group" = 'PRE_DONATION', "sortOrder" = 15, "updatedAt" = CURRENT_TIMESTAMP WHERE "code" = 'PLT';
UPDATE "LabTest" SET "active" = false, "updatedAt" = CURRENT_TIMESTAMP WHERE "code" IN ('RBC', 'WBC', 'HCT', 'NAT', 'ANTIBODY');
