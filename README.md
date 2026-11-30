# LifeDrop: Quản lý người hiến máu

Next.js 15 (App Router) · Prisma + PostgreSQL · Auth.js v5 · Tailwind (component kiểu shadcn/ui).

## Chạy lần đầu

```bash
npm install
cp .env.example .env          # rồi sửa AUTH_SECRET (npx auth secret), tài khoản admin, SMTP
npm run db:up                 # PostgreSQL trong Docker, cổng 5440
npx prisma migrate deploy     # tạo bảng
npm run db:seed               # ADMIN đầu tiên, loại hiến mặc định, danh mục xét nghiệm
npm run dev                   # http://localhost:3100
```

- Người hiến: `/login` (CCCD + mật khẩu), `/register`, `/forgot-password`
- Quản trị: `/admin/login` (email + mật khẩu)

## Nhập lượt hiến (menu "Nhập lượt hiến", `/admin/intake`)

Chia 5 bước. Mỗi bước bấm **Lưu và tiếp tục** hoặc **Lưu và thoát**, dữ liệu được lưu ngay.

1. **Người hiến**: gõ CCCD. Có hồ sơ thì chọn; chưa có thì tạo nhanh ngay trên trang.
2. **Thông tin hiến**: loại hiến, ngày, địa điểm, lượng máu. Lưu bước này là tạo lượt hiến (trạng thái chờ duyệt).
3. **Khám lâm sàng**: cân nặng, mạch, huyết áp, nhiệt độ, tình trạng chung.
4. **Xét nghiệm**: nhóm máu xác nhận và các xét nghiệm trong danh mục. Mỗi xét nghiệm có thể có:
   - chỉ số (kèm đơn vị, khoảng tham chiếu; cờ Cao/Thấp tự tính theo giới tính);
   - kết luận Âm/Dương tính (nhân viên chọn tay);
   - ghi chú.

   Ô trống nghĩa là chưa có kết quả. Có thể lưu khi mới nhập một phần và bổ sung sau.
5. **Kết luận**: tóm tắt và cảnh báo (thiếu kết quả, chỉ số bất thường, dương tính); chọn đủ/không đủ điều kiện, kết luận, ghi chú bác sĩ.

Lượt đang nhập dở hiện ở cột "Đang nhập dở" của trang Nhập lượt hiến và có nút "Nhập tiếp" ở trang chi tiết lượt hiến.

## Danh mục xét nghiệm (menu "Xét nghiệm", chỉ ADMIN)

Seed sẵn:
- **Trước hiến**: Hb, HBsAg test nhanh
- **Huyết học**: RBC, WBC, PLT, Hct
- **Sàng lọc sau hiến**:
  - HIV Ag/Ab, HBsAg, Anti-HCV, Giang mai: chỉ số S/CO và Âm/Dương
  - Sốt rét, NAT, Kháng thể bất thường: chỉ Âm/Dương

Admin thêm/sửa tên, nhóm, kiểu kết quả, đơn vị, khoảng tham chiếu (chung và riêng cho nữ), thứ tự, và bật/tắt từng xét nghiệm. Xét nghiệm tắt không hiện ở lượt hiến mới; lượt cũ vẫn giữ kết quả.

## Vai trò

| | Nhân viên (STAFF) | Quản trị (ADMIN) |
|---|---|---|
| Thêm/sửa người hiến, nhập lượt hiến | ✓ | ✓ |
| Sửa lượt hiến chờ duyệt | ✓ | ✓ |
| Sửa lượt hiến đã công bố | | ✓ |
| Duyệt/công bố, thu hồi, xoá lượt hiến | | ✓ |
| Cấu hình xét nghiệm, loại hiến, tài khoản | | ✓ |

## Quy tắc chính

- Người hiến chỉ thấy lượt hiến **đã công bố**, gồm đầy đủ chỉ số, đơn vị, tham chiếu và đánh giá.
- Admin vẫn công bố được khi còn xét nghiệm chưa có kết quả; hộp xác nhận sẽ nhắc số xét nghiệm còn thiếu.
- Ngày được hiến lại = ngày hiến + số ngày của loại hiến (lưu lúc nhập/sửa). Ngày hiến tiếp theo của một người
  là ngày muộn nhất trong các lượt hiến của họ. Đổi số ngày của loại hiến không làm thay đổi lượt cũ.
- Đăng ký: CCCD mới thì tạo hồ sơ. Nếu CCCD đã có hồ sơ do nhân viên tạo, phải khớp SĐT + ngày sinh mới được liên kết.
- Quên mật khẩu: gửi link (hiệu lực 30 phút, dùng 1 lần) tới email trong hồ sơ. Chưa cấu hình `SMTP_HOST`
  thì link được in ra console của server.
- Nếu hồ sơ chưa có nhóm máu, hệ thống lấy nhóm máu xác nhận ở bước Xét nghiệm.

## Kiểm thử tự động

```bash
npm run build && npm run start       # server ở cổng 3100
npm run test:e2e                     # chạy ngầm; HEADED=1 npm run test:e2e để xem trên Chrome
```

Kịch bản ở `e2e/intake.mjs`, dùng Google Chrome có sẵn trên máy (`CHROME_PATH` để đổi đường dẫn).
Mỗi lần chạy tạo một nhân viên, một người hiến và một xét nghiệm thử (đã tắt) trong DB.

## Để sau

- Gửi tin nhắn Zalo nhắc hiến lại: trang `/admin/due` đã có danh sách người đến hạn (`getDueDonors` trong
  `src/lib/queries.ts`), có thể gắn Zalo ZNS vào đó.
