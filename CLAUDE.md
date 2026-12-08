# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

LifeDrop: web quản lý người hiến máu. Next.js 15 (App Router, React 19) · Prisma 6 + PostgreSQL · Auth.js v5 (Credentials, JWT) · Tailwind 4. Giao diện, nhãn, thông báo lỗi và comment đều bằng tiếng Việt. Nghiệp vụ chi tiết (6 bước nhập, phiếu BM01, quy tắc, vai trò) xem README.md.

## Bản test / bản chính (bắt buộc)

- Làm việc trên nhánh **`test`**; bản test chạy `npm run dev` (3100) với CSDL **`lifedrop_test`** (`.env`).
- Bản chính = Docker `lifedrop-web` (3200), CSDL `lifedrop`, image build từ nhánh **`main`** bằng `npm run deploy:prod`.
- **Mặc định mọi thay đổi chỉ làm ở bản test.** Chỉ build bản chính khi người dùng nói rõ (vd "lên bản chính", "build bản chính"). Người dùng không nói gì → cứ làm ở bản test.
- Khi **không** được bảo: không merge vào `main`, không push `main`, không chạy `npm run deploy:prod` / `docker compose up --build web`, không ghi vào CSDL `lifedrop`.
- **Làm xong mỗi việc ở bản test thì hỏi lại người dùng: "Có muốn đẩy lên bản chính không?"**; chỉ khi họ đồng ý mới merge `test` → `main`, push và `npm run deploy:prod`.
- Quy trình đầy đủ: README mục "Bản test và bản chính".

## Lệnh

- `npm run db:up`: PostgreSQL trong Docker, cổng **5440** (chỉ 127.0.0.1); chứa cả CSDL `lifedrop` (chính) và `lifedrop_test`
- `npx prisma migrate deploy` / `npm run db:migrate` (tạo migration mới) / `npm run db:seed` (`prisma/seed.ts`: ADMIN đầu tiên từ `SEED_ADMIN_*`, loại hiến, danh mục xét nghiệm)
- `npm run dev`: http://localhost:3100 (cổng 3100, không phải 3000)
- `npm run build`, `npm run lint`
- `npm install` tự chạy `prisma generate` (postinstall); sau khi sửa `schema.prisma` cần migrate để client cập nhật.

### Kiểm thử
Không có unit test. Chỉ có một kịch bản e2e `e2e/intake.mjs` (script Node dùng playwright-core + Chrome cài sẵn, không phải Playwright test runner, không chạy riêng từng bước được):
`npm run build && npm run start` rồi `npm run test:e2e` (`HEADED=1` để xem; `BASE_URL`, `CHROME_PATH` để đổi). Kết quả PASS/FAIL in ra console (exit code 1 nếu có FAIL), ảnh chụp ở `e2e/shots/`. Mỗi lần chạy tạo dữ liệu thật trong DB (nhân viên, người hiến, xét nghiệm thử đã tắt).

## Kiến trúc

### Hai loại người dùng, hai provider
- `src/auth.config.ts`: phần chạy được ở Edge (dùng bởi `src/middleware.ts`); không import Prisma/bcrypt vào đây.
- `src/auth.ts`: hai Credentials provider: `staff` (email, bảng `StaffUser`, role ADMIN/STAFF) và `donor` (CCCD, bảng `Donor`). JWT mang `kind: "staff" | "donor"` và `role`.
- Middleware chỉ chặn thô theo `kind` (`/admin/*` → staff, `/portal/*` → donor). Kiểm tra thật nằm ở `src/lib/session.ts`: `requireStaff()` / `requireAdmin()` / `requireDonor()` đọc lại DB (tài khoản bị khoá bị đẩy ra). Mọi page và server action phải gọi một trong các hàm này.
- Quyền sửa lượt hiến: `canEditDonation` trong `src/lib/permissions.ts` (STAFF chỉ sửa DRAFT).

### Route
- `src/app/(auth)`: đăng nhập/đăng ký/quên mật khẩu của người hiến; `src/app/admin/login`.
- `src/app/admin/(panel)/*`: khu quản trị (layout chung `app-shell`). Mỗi khu có `actions.ts` ("use server") cạnh các page.
- `src/app/portal/*`: cổng người hiến, chỉ thấy lượt hiến `PUBLISHED`.
- `admin/(panel)/reports/export/route.ts`: xuất Excel (exceljs), dùng cùng bộ lọc với trang báo cáo qua `src/lib/reports.ts` (`parseReportFilters` → `reportWhere` → `getReportData`).

### Mẫu form + server action
- Action có chữ ký `(prev: FormState, formData) => Promise<FormState>`, client dùng `useActionState`.
- Validate bằng zod trong `src/lib/validators.ts`; lỗi trả `{ errors: zodErrors(...), values: safeValues(formData) }` (`src/lib/form.ts`). `safeValues` bỏ trường mật khẩu và sinh `__key`; form đặt `key={formKey(state)}` để remount giữ lại giá trị đã nhập (React 19 reset form sau action).
- Sau khi ghi: `revalidatePath(...)` rồi `redirect(...)`.

### Nhập lượt hiến 6 bước (`admin/(panel)/intake`)
- `data.ts` định nghĩa `STEPS` (donor, info, questionnaire, clinical, labs, conclusion), `stepHref`, `resumeStep`. Bước 1 ở `/admin/intake`; lưu bước 2 mới tạo `Donation` (DRAFT); bước 3–6 ở `/admin/intake/[id]/<step>`.
- Phiếu đăng ký theo mẫu BM01 QTKT-HH: câu hỏi, cam kết, đầu phiếu trong `src/lib/questionnaire.ts`; phiếu in A4 ở `admin/print/questionnaire`. Kết luận khám 350/250/Ngừng hiến dùng `decisionOf`/`decisionLabel` trong `src/lib/labels.ts`.
- `Donation.currentStep` lưu bước đã hoàn thành gần nhất (2..6) để "Nhập tiếp". Nút submit gửi `intent=next|exit`; `finish()` trong `intake/actions.ts` quyết định redirect.
- Duyệt: `publishDonation` / `publishDonations` (hàng loạt) trong `donations/actions.ts`, chỉ ADMIN. Tự động duyệt: `src/lib/auto-publish.ts` (`autoPublishCheck`, `runAutoPublish`, 2 tiếng từ `Donation.concludedAt`), chạy mỗi 5 phút từ `src/instrumentation.ts` và khi mở trang Tổng quan / Lượt hiến.
- Xét nghiệm là danh mục động (`LabTest`, `resultType` NUMERIC/QUALITATIVE/BOTH, khoảng tham chiếu chung + riêng nữ); kết quả ở `DonationLabResult`. `LabTest.hasMethod` (cột phương pháp MDTĐ/NAT → `DonationLabResult.methodImmuno/methodNat`), `allowRecentDonor` (kết quả `RECENT_DONOR` "Đã hiến trong 12 tháng" = bỏ qua, cờ `SKIPPED`). Logic cờ Cao/Thấp/Dương tính, tóm tắt thiếu kết quả nằm trong `src/lib/labs.ts` (`flagsOf`, `labSummary`, `testsForDonation`): dùng lại, đừng tự tính.

### Quy ước dữ liệu
- Cột ngày là `@db.Date`, lưu UTC 00:00. Luôn dùng `src/lib/dates.ts` (`parseDateInput`, `toDateInput`, `todayUtc`, `formatDate`) để không lệch ngày.
- `nextEligibleDate` = ngày hiến + số ngày của loại hiến, **lưu cố định** lúc nhập/sửa (`calcNextEligibleDate`); ngày hiến tiếp của một người là max qua các lượt (`getNextEligibleDate`, `getDueDonors` trong `src/lib/queries.ts`).
- Nhãn hiển thị cho enum (giới tính, nhóm máu, trạng thái, hình thức hiến…) lấy từ `src/lib/labels.ts`.
- Prisma client dùng chung qua `src/lib/db.ts`; file chỉ chạy server có `import "server-only"`.
- Component UI kiểu shadcn gom trong một file `src/components/ui/index.tsx`; `cn()` ở `src/lib/utils.ts`.
- Email (`src/lib/mail.ts`): không có `SMTP_HOST` thì in link ra console server.

### Khác
- `docs/redesign-prompts/`: bộ prompt để làm lại giao diện bằng công cụ AI khác, không phải code chạy.
