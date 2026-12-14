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

## Bản test và bản chính

| | Bản test | Bản chính |
|---|---|---|
| Địa chỉ | http://localhost:3100 (chỉ máy này) | https://lifedrop.bvdkbacninhso1.vn (nội bộ: http://10.4.9.62:3200) |
| Code | nhánh `test` (thư mục đang sửa), `npm run dev` | nhánh `main`, Docker `lifedrop-web` |
| CSDL | `lifedrop_test` (`.env`) | `lifedrop` |

Quy trình: sửa và thử trên nhánh `test` (push `origin test`). Khi duyệt lên bản chính:

```bash
git checkout main && git merge test && git push origin main
npm run deploy:prod            # build bản chính từ main, tự áp migration
git checkout test
```

Chép lại dữ liệu bản chính sang bản test (xoá sạch dữ liệu test; dừng `npm run dev` trước):

```bash
docker exec lifedrop-db-1 sh -c "dropdb -U lifedrop --if-exists lifedrop_test && createdb -U lifedrop lifedrop_test && pg_dump -U lifedrop lifedrop | psql -q -U lifedrop lifedrop_test"
```

## Chạy bằng Docker (cho người khác truy cập)

Service `web` trong `docker-compose.yml` (container `lifedrop-web`) dùng chung DB `db` (container `lifedrop-db-1`), mở cổng **3200** trên máy chủ (cổng 3000 trong container). Cấu hình ở `.env.docker` (không commit): `AUTH_SECRET`, `AUTH_TRUST_HOST=true`, `APP_URL`, SMTP. `DATABASE_URL` đặt sẵn trong compose (đi trong mạng Docker).

```bash
npm run deploy:prod                # build từ nhánh main (đã push) + chạy lại bản chính
docker logs -f lifedrop-web        # xem log (link quên mật khẩu in ở đây nếu chưa cấu hình SMTP)
docker compose restart web         # khởi động lại
```

Khi chạy, container tự áp migration còn thiếu. Tên miền công khai: `APP_URL="https://lifedrop.bvdkbacninhso1.vn"` trong `.env.docker` (đổi thì chạy lại `docker compose up -d web`).

Đưa ra Internet (IT làm): reverse proxy HTTPS `lifedrop.bvdkbacninhso1.vn` → `http://10.4.9.62:3200`, chuyển tiếp header `Host`, `X-Forwarded-Proto: https`, `X-Forwarded-Host`.

## Nhập lượt hiến (menu "Nhập lượt hiến", `/admin/intake`)

Chia 6 bước. Mỗi bước bấm **Lưu và tiếp tục** hoặc **Lưu và thoát**, dữ liệu được lưu ngay.

1. **Người hiến**: gõ CCCD. Có hồ sơ thì chọn; chưa có thì tạo nhanh ngay trên trang.
2. **Thông tin hiến**: loại hiến, ngày hiến (cũng là ngày lấy máu), địa điểm, hình thức hiến (Tự nguyện / Tính tiền). Lưu bước này là tạo lượt hiến (trạng thái chờ duyệt).
3. **Phiếu đăng ký** (khung "Dành cho người hiến máu" của phiếu BM01): câu ①–⑦ Có/Không. Nếu người hiến đã điền online thì phiếu được gắn sẵn; nếu chưa thì nhân viên gõ lại từ phiếu giấy. Mọi câu trả lời **Có** đều được tô vàng cần bác sĩ chú ý.
4. **Khám lâm sàng** (khung "Dành cho cán bộ y tế", theo thứ tự trên phiếu):
   - khám lâm sàng: cân nặng, mạch, huyết áp, nhiệt độ, tình trạng lâm sàng
   - kết luận: **Hiến máu được 350 ml / 250 ml**, hoặc **Ngừng hiến** (bắt buộc ghi lí do); người khám
   - xét nghiệm trước hiến (nhóm "Trước hiến": HST/Hb, PLT, HBV/HBsAg test nhanh); **Người XN (HST, PLT)**, **Người XN (HBV)**
   - HBsAg test nhanh: chọn kết quả **Âm tính / Dương tính / Đã hiến trong 12 tháng**. "Đã hiến trong 12 tháng" = bỏ qua xét nghiệm này (tính là đã có kết quả, cờ "Bỏ qua", không cảnh báo)
   - lấy máu: lượng máu (ml), phản ứng, người lấy máu
5. **Xét nghiệm** (xét nghiệm sau hiến máu): nhóm máu ABO, Rh(D) và các xét nghiệm sàng lọc (HBV, HCV, HIV, Giang mai, Sốt rét); **Người sao KQ xét nghiệm** (chọn từ danh sách); **Người nhập máy tính** tự ghi theo tài khoản lưu bước này. Mỗi xét nghiệm có thể có:
   - chỉ số (kèm đơn vị, khoảng tham chiếu; cờ Cao/Thấp tự tính theo giới tính);
   - kết luận Âm/Dương tính (nhân viên chọn tay);
   - **phương pháp** (chỉ HBsAg, Anti-HCV, HIV): tích **Miễn dịch tự động** và/hoặc **NAT**, vẫn nhập một kết quả chung;
   - ghi chú.

   Ô trống nghĩa là chưa có kết quả. Có thể lưu khi mới nhập một phần và bổ sung sau.
6. **Kết luận**: tóm tắt và cảnh báo (phiếu đăng ký có câu cần chú ý, thiếu kết quả, chỉ số bất thường, dương tính); chọn đủ/không đủ điều kiện, **bác sĩ kết luận** (bắt buộc, chọn từ danh sách), kết luận, ghi chú bác sĩ.

## Duyệt (công bố) lượt hiến

- **Duyệt tay** (chỉ ADMIN): nút "Duyệt và công bố" ở trang chi tiết lượt hiến.
- **Duyệt hàng loạt** (chỉ ADMIN): tab "Chờ duyệt" của trang Lượt hiến, tích từng lượt hoặc "Chọn tất cả" rồi bấm "Duyệt N lượt đã chọn". Lượt chưa xong bước Kết luận không chọn được.
- **Tự động duyệt**: 2 tiếng sau lần lưu bước 6 Kết luận gần nhất, lượt chờ duyệt được tự công bố nếu **tất cả** đều bình thường:
  - đủ kết quả xét nghiệm, không có Cao/Thấp/Dương tính ("Đã hiến trong 12 tháng" tính là bình thường);
  - kết luận khám "Hiến máu được 350/250 ml";
  - bác sĩ kết luận "Đủ điều kiện";
  - phiếu đăng ký không có câu trả lời "Có" (kể cả câu ① đã từng hiến máu).

  Trang chi tiết lượt hiến ghi giờ sẽ tự duyệt, hoặc lí do không tự duyệt được. Lượt tự duyệt có nhãn "Duyệt tự động". Server kiểm tra mỗi 5 phút (`src/instrumentation.ts`) và mỗi lần mở trang Tổng quan / Lượt hiến. Thu hồi công bố thì lượt đó không tự duyệt lại cho tới khi lưu lại bước Kết luận.

Lượt đang nhập dở hiện ở cột "Đang nhập dở" của trang Nhập lượt hiến và có nút "Nhập tiếp" ở trang chi tiết lượt hiến.

## Phiếu đăng ký hiến máu (mẫu BM01 QTKT-HH)

Ai nhập phần nào:

| Phần trên phiếu | Người nhập |
|---|---|
| Họ tên, ngày sinh, giới, số CCCD | Nhân viên (người hiến chỉ xem) |
| Nghề nghiệp, cơ quan/trường lớp, địa chỉ thường trú, địa chỉ liên lạc, SĐT, nơi cấp CCCD | Người hiến (online) hoặc nhân viên |
| Câu hỏi ①–⑦ (⑦ chỉ cho nữ) + cam kết | Người hiến (online); chưa điền online thì nhân viên gõ lại từ giấy ở bước 3 |
| Khung "Dành cho cán bộ y tế": khám, kết luận 350/250 ml, XN trước hiến, lấy máu, XN sau hiến, người sao KQ | Nhân viên (bước 4, 5) |
| Bác sĩ kết luận, đủ/không đủ điều kiện | Nhân viên (bước 6) |

- **Người hiến** điền phiếu trước mỗi lần đi hiến ở menu "Phiếu đăng ký hiến máu" (`/portal/questionnaire`): kiểm tra thông tin cá nhân, trả lời các câu hỏi Có/Không, tích ô cam kết. Phiếu được sửa tới khi nhân viên tiếp nhận. Email và điện thoại bàn sửa ở trang Hồ sơ.
- **Nhân viên** thấy "Đã điền phiếu online" ở bước 1; lưu bước 2 thì phiếu tự gắn vào lượt hiến.
- **In phiếu** (khổ A4 theo bố cục BM01, đầu phiếu "Sở Y tế thành phố Bắc Ninh / Bệnh viện Đa khoa Bắc Ninh số 1", mã vạch Code 128 là số CCCD, cuối phiếu có cuống "Phiếu hiến máu tình nguyện" để cắt rời):
  - phiếu trắng: `/admin/print/questionnaire` (nút "In phiếu trắng" ở Nhập lượt hiến và Người hiến)
  - phiếu điền sẵn: `?donorId=` hoặc `?donationId=` (nút ở bước 1, bước 3, hồ sơ người hiến, chi tiết lượt hiến); in kèm các ô đã tích nếu người hiến đã điền online.
- Đầu phiếu và câu hỏi nằm trong `src/lib/questionnaire.ts`.
- Hồ sơ có thêm: nơi cấp CCCD, địa chỉ thường trú, địa chỉ liên lạc, điện thoại bàn, số GCNHMTN (chỉ nhân viên nhập).
- Đổi sang mẫu BM01 (migration `20261204020435_bm01_form`) đã xoá các phiếu điền theo mẫu cũ.

## Bác sĩ (menu "Bác sĩ", `/admin/doctors`, chỉ ADMIN)

- Admin thêm, sửa tên, bật/tắt bác sĩ. Bác sĩ đã tắt không hiện trong danh sách chọn ở lượt mới; lượt cũ vẫn giữ tên.
- Dùng để chọn người khám, người XN trước hiến, người lấy máu (bước 4), người sao KQ xét nghiệm (bước 5) và bác sĩ kết luận (bước 6).
- Tên bác sĩ kết luận, người khám và người lấy máu hiện trên trang kết quả, cả với người hiến.
- Phiếu in theo lượt hiến điền sẵn khung "Dành cho cán bộ y tế".

## Danh mục xét nghiệm (menu "Xét nghiệm", chỉ ADMIN)

Seed sẵn theo phiếu BM01:
- **Trước hiến**: Hb (HST), PLT, HBsAg test nhanh (HBV)
- **Sàng lọc sau hiến**:
  - HIV Ag/Ab, HBsAg, Anti-HCV, Giang mai: chỉ số S/CO và Âm/Dương (HIV, HBsAg, Anti-HCV có cột phương pháp MDTĐ/NAT)
  - Sốt rét: chỉ Âm/Dương
- Có sẵn nhưng **đã tắt** (không có trên phiếu, admin bật lại được): RBC, WBC, Hct, NAT, Kháng thể bất thường

Admin thêm/sửa tên, nhóm, kiểu kết quả, đơn vị, khoảng tham chiếu (chung và riêng cho nữ), thứ tự, bật/tắt từng xét nghiệm, và với xét nghiệm có Âm/Dương: "Có cột phương pháp (MDTĐ / NAT)", "Cho chọn Đã hiến trong 12 tháng". Xét nghiệm tắt không hiện ở lượt hiến mới; lượt cũ vẫn giữ kết quả.

## Nhóm máu hiếm (menu "Nhóm máu hiếm", `/admin/rare-blood`)

- Trong hồ sơ người hiến (Thêm/Sửa hồ sơ, Tạo nhanh ở bước 1), nhân viên hoặc admin tích ô **"Nhóm máu hiếm / đặc biệt"** và ghi rõ loại (vd. Rh−, Bombay…). Người hiến tự đăng ký không tự đánh dấu được.
- Người được đánh dấu có nhãn ★ "Nhóm máu hiếm" ở danh sách, hồ sơ, màn hình nhập lượt hiến và trang Đến hạn. Người hiến thấy dòng này trong hồ sơ của mình nhưng không sửa được.
- Trang "Nhóm máu hiếm" liệt kê tất cả người được đánh dấu.
  - Tìm theo tên, CCCD, SĐT hoặc loại hiếm; lọc theo nhóm máu và Rh.
  - Có kèm ngày được hiến lại.
- Ở trang Người hiến có thêm ô lọc "Chỉ nhóm máu hiếm".

## Báo cáo (menu "Báo cáo", `/admin/reports`, chỉ ADMIN)

- Lọc theo khoảng ngày (mặc định từ đầu tháng tới hôm nay), loại hiến, hình thức (Tự nguyện / Tính tiền), trạng thái.
- 4 thẻ số liệu: lượt hiến, người hiến, tổng lượng máu, tỉ lệ đủ điều kiện.
- Biểu đồ:
  - lượt hiến theo ngày (khoảng lọc dài hơn 62 ngày thì gộp theo tháng)
  - theo loại hiến
  - Tự nguyện / Tính tiền
  - theo nhóm máu
  - kết luận của bác sĩ và kết quả xét nghiệm
- **Xuất Excel** (`/admin/reports/export?...`, cùng bộ lọc), gồm 3 sheet:
  - **Danh sách**: từng lượt hiến kèm thông tin người hiến
  - **Theo ngày**
  - **Theo loại**

## Vai trò

| | Nhân viên (STAFF) | Quản trị (ADMIN) |
|---|---|---|
| Thêm/sửa người hiến, nhập lượt hiến | ✓ | ✓ |
| Sửa lượt hiến chờ duyệt | ✓ | ✓ |
| Sửa lượt hiến đã công bố | | ✓ |
| Duyệt/công bố (từng lượt, hàng loạt), thu hồi, xoá lượt hiến | | ✓ |
| Cấu hình xét nghiệm, loại hiến, bác sĩ, tài khoản | | ✓ |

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
