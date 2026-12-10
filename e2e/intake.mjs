/**
 * Kiểm thử end-to-end luồng nhập lượt hiến chia bước + xét nghiệm có chỉ số.
 * Yêu cầu: server đang chạy ở http://localhost:3100, DB đã seed, có Google Chrome.
 * Chạy: npm run test:e2e   (thêm HEADED=1 để xem trên cửa sổ Chrome)
 */
import { chromium } from "playwright-core";
import ExcelJS from "exceljs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const DIR = path.dirname(fileURLToPath(import.meta.url));
const SHOTS = path.join(DIR, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

const uniq = String(Date.now()).slice(-9);
const cccd = "0" + uniq + "11";
const donorName = `Lê Thị Test ${uniq.slice(-4)}`;
const labName = `Ferritin E2E ${uniq.slice(-4)}`;
const staffEmail = `nv${uniq}@lifedrop.local`;
const doctorName = `BS. E2E ${uniq.slice(-4)}`;
const doctorOff = `BS. Nghỉ E2E ${uniq.slice(-4)}`;
const rareNote = `Rh− (test ${uniq.slice(-4)})`;
const results = [];
const check = (name, ok, extra = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: !process.env.HEADED,
  slowMo: process.env.HEADED ? 250 : 0,
});
const errors = [];
const pages = [];
async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  pages.push(p);
  return p;
}
const shot = (p, n) => p.screenshot({ path: path.join(SHOTS, n + ".png"), fullPage: true });
const login = async (p, email, pw) => {
  await p.goto(BASE + "/admin/login");
  await p.fill("#email", email);
  await p.fill("#password", pw);
  await p.click("button[type=submit]");
  await p.waitForURL(BASE + "/admin");
};
/** Trả lời mọi câu của phiếu đăng ký: mặc định "Không", các câu trong `yes` chọn "Có". */
const answerAll = async (p, yes = []) => {
  for (const input of await p.locator("[data-question] input[value=NO]").all()) await input.check();
  for (const k of yes) await p.check(`[data-question=${k}] input[value=YES]`);
};
const row = (p, name) => p.locator("tr", { has: p.locator(`td:text-is("${name}")`) });

try {
  // Admin tạo nhân viên
  const admin = await newPage();
  await login(admin, "admin@lifedrop.local", "Admin@123");
  check("Trang Tổng quan có nút lớn Nhập lượt hiến", (await admin.locator("main a:has-text('Nhập lượt hiến')").count()) > 0);
  await admin.goto(BASE + "/admin/staff");
  await admin.fill("#s-name", "Nhân viên E2E");
  await admin.fill("#s-email", staffEmail);
  await admin.fill("#s-password", "Staff@123");
  await admin.click("button:has-text('Tạo tài khoản')");
  await admin.waitForSelector(`text=Đã tạo tài khoản ${staffEmail}`);

  // Admin thêm bác sĩ (1 đang làm, 1 đã tắt)
  await admin.goto(BASE + "/admin/doctors");
  check("Menu 'Bác sĩ' cho admin", (await admin.locator("header nav").first().innerText()).includes("Bác sĩ"));
  for (const n of [doctorName, doctorOff]) {
    await admin.locator("form").last().locator("input[name=name]").fill(n);
    await admin.locator("form").last().locator("button:has-text('Thêm')").click();
    await admin.waitForSelector(`text=Đã thêm “${n}”`);
    await admin.goto(BASE + "/admin/doctors");
  }
  const offForm = admin.locator("form", { has: admin.locator(`input[value="${doctorOff}"]`) });
  await offForm.locator("input[name=active]").uncheck();
  await offForm.locator("button:has-text('Lưu')").click();
  await offForm.locator("text=Đã lưu.").waitFor();
  check("Admin thêm và tắt bác sĩ", true);

  // Nhân viên: menu Nhập lượt hiến -> CCCD mới -> tạo nhanh
  const staff = await newPage();
  await login(staff, staffEmail, "Staff@123");
  const nav = await staff.locator("header nav").first().innerText();
  check("Menu có 'Nhập lượt hiến'", nav.includes("Nhập lượt hiến"));
  check("Nhân viên không thấy menu 'Xét nghiệm'", !nav.includes("Xét nghiệm"));
  check("Nhân viên không thấy menu 'Bác sĩ'", !nav.includes("Bác sĩ"));
  await staff.goto(BASE + "/admin/doctors");
  check("Nhân viên vào /admin/doctors bị chặn", staff.url().includes("denied=1"));
  await staff.goto(BASE + "/admin");
  await staff.click("header nav >> text=Nhập lượt hiến");
  await staff.waitForURL(/\/admin\/intake$/);
  await staff.fill("input[name=cccd]", cccd);
  await staff.click("button:has-text('Tìm')");
  await staff.waitForSelector("text=Chưa có hồ sơ");
  check("CCCD mới → hiện form tạo nhanh", true);
  await staff.fill("#fullName", donorName);
  await staff.fill("#dob", "1998-05-20");
  await staff.selectOption("#gender", "FEMALE");
  await staff.fill("#phone", "0911222333");
  await staff.check("#rareBlood");
  await staff.fill("#rareBloodNote", rareNote);
  await staff.click("button:has-text('Tạo hồ sơ và tiếp tục')");
  await staff.waitForURL(/\/admin\/intake\/info\?donorId=/);
  check("Tạo nhanh xong → sang bước 2", true);
  check("Dải thông tin người hiến có nhãn 'Nhóm máu hiếm'", (await staff.locator(`text=Nhóm máu hiếm: ${rareNote}`).count()) > 0);

  // Bước 2
  await staff.selectOption("#donationTypeId", { label: "Máu toàn phần (120 ngày)" });
  await staff.fill("#donatedAt", "2026-11-25");
  await staff.fill("#location", "Điểm hiến E2E");
  check("Bước 2 không còn ô Lượng máu (chuyển sang mục Lấy máu)", (await staff.locator("#volumeMl").count()) === 0);
  await staff.check("input[name=payment][value=PAID]");
  check("Xem trước ngày hiến lại 25/03/2027", (await staff.locator("text=25/03/2027").count()) > 0);
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/admin\/intake\/[^/]+\/questionnaire$/);
  const donationId = staff.url().split("/").at(-2);
  check("Bước 2 lưu → tạo lượt hiến, sang bước 3 Phiếu đăng ký", !!donationId);

  // Bước 3: phiếu giấy (người hiến chưa điền online)
  check("Bước 3 báo chưa điền phiếu online", (await staff.locator("text=chưa điền phiếu online").count()) > 0);
  check("Người hiến nữ: có mục câu hỏi dành cho phụ nữ", (await staff.locator("[data-question=q7]").count()) === 1);
  check("Phiếu theo BM01: có câu ⑥ trợ cấp tàn tật / chất độc da cam", (await staff.locator("[data-question=q6]").count()) === 1);
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForSelector("text=Còn câu hỏi chưa chọn Có hoặc Không");
  check("Phiếu thiếu câu trả lời → báo lỗi", (await staff.locator("text=Chọn Có hoặc Không").count()) > 0);
  await answerAll(staff, ["q1"]);
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/clinical$/);
  check("Nhập phiếu giấy xong → sang Khám lâm sàng", true);

  // Bước 4: xét nghiệm trước hiến + khám + nhận định + lấy máu
  const hb = row(staff, "Hemoglobin (Hb)");
  check("Bước 4 có xét nghiệm trước hiến (Hb, PLT, HBsAg test nhanh)",
    (await hb.count()) === 1 && (await row(staff, "Tiểu cầu (PLT)").count()) === 1 && (await row(staff, "HBsAg test nhanh").count()) === 1);
  await row(staff, "Tiểu cầu (PLT)").locator("input[name^=num_]").fill("250");
  check("Tham chiếu Hb cho nữ là ≥ 120", (await hb.innerText()).includes("≥ 120"));
  await hb.locator("input[name^=num_]").fill("110");
  check("Hb 110 → cờ Thấp ngay khi gõ", (await hb.locator("text=Thấp").count()) > 0);
  const rapid = row(staff, "HBsAg test nhanh");
  const rapidOpts = await rapid.locator("select[name^=qual_] option").allInnerTexts();
  check("HBsAg test nhanh: chọn kết quả Âm tính / Dương tính / Đã hiến trong 12 tháng",
    ["Âm tính", "Dương tính", "Đã hiến trong 12 tháng"].every((x) => rapidOpts.includes(x)), rapidOpts.join(", "));
  await rapid.locator("select[name^=qual_]").selectOption("RECENT_DONOR");
  check("Đã hiến trong 12 tháng → cờ Bỏ qua", (await rapid.locator("text=Bỏ qua").count()) > 0);
  const examinerOpts = await staff.locator("#examinerId option").allInnerTexts();
  check("Danh sách người khám có bác sĩ đang làm, không có bác sĩ đã tắt", examinerOpts.includes(doctorName) && !examinerOpts.includes(doctorOff));
  await staff.check("input[name=decision][value=DEFER]");
  await staff.fill("#weightKg", "52");
  await staff.fill("#pulse", "80");
  await staff.fill("#bpSystolic", "110");
  await staff.fill("#bpDiastolic", "120");
  await staff.fill("#temperature", "36.7");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForSelector("text=Huyết áp tâm trương phải nhỏ hơn tâm thu");
  check("Bước 4 báo lỗi huyết áp, giữ giá trị", (await staff.inputValue("#weightKg")) === "52");
  check("Ngừng hiến máu mà không ghi lí do → báo lỗi", (await staff.locator("text=Ghi lí do ngừng hiến máu").count()) > 0);
  check("Lỗi không làm mất Hb đã gõ", (await row(staff, "Hemoglobin (Hb)").locator("input[name^=num_]").inputValue()) === "110");
  await staff.fill("#bpDiastolic", "70");
  await staff.check("input[name=decision][value=\"350\"]");
  await staff.selectOption("#examinerId", { label: doctorName });
  await staff.selectOption("#hbTesterId", { label: doctorName });
  await staff.selectOption("#hbvTesterId", { label: doctorName });
  check("Mục Lấy máu hiện sẵn ngày hiến 25/11/2026", (await staff.locator("text=Ngày lấy máu: 25/11/2026").count()) > 0);
  await staff.fill("#volumeMl", "340");
  await staff.selectOption("#collectorId", { label: doctorName });
  await staff.fill("#reaction", "Không phản ứng.");
  await shot(staff, "11-clinical");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/labs$/);
  check("Bước 5 không còn ô Hb (đã chuyển sang bước 4)", (await row(staff, "Hemoglobin (Hb)").count()) === 0);

  // Bước 5: nhập một phần
  const hiv = row(staff, "HIV Ag/Ab");
  await hiv.locator("input[name^=num_]").fill("0,2");
  await hiv.locator("label:has-text('Âm tính')").click();
  check("HIV 0,2 S/CO + Âm tính → Bình thường", (await hiv.locator("text=Bình thường").count()) > 0);
  check("Bước 5 có cột Phương pháp", (await staff.locator("th:has-text('Phương pháp')").count()) === 1);
  check("HIV có ô Miễn dịch tự động + NAT, Giang mai không có",
    (await hiv.locator("input[name^=mi_]").count()) === 1 && (await hiv.locator("input[name^=nat_]").count()) === 1 &&
    (await row(staff, "Giang mai (TPHA)").locator("input[name^=mi_]").count()) === 0);
  await hiv.locator("input[name^=mi_]").check();
  await hiv.locator("input[name^=nat_]").check();
  check("Bước 5 không còn XN ngoài phiếu (RBC, NAT)", (await row(staff, "Hồng cầu (RBC)").count()) === 0 && (await row(staff, "NAT (HIV/HBV/HCV)").count()) === 0);
  await row(staff, "HBsAg").locator("input[name^=num_]").fill("abc");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForSelector("text=Có chỉ số không hợp lệ");
  check("Chỉ số không phải số → báo lỗi, giữ dữ liệu", (await hiv.locator("input[name^=num_]").inputValue()) === "0,2");
  await row(staff, "HBsAg").locator("input[name^=num_]").fill("");
  await shot(staff, "01-labs-partial");
  await staff.click("button:has-text('Lưu và thoát')");
  await staff.waitForURL(new RegExp(`/admin/donations/${donationId}\\?saved=1`));
  check("Lưu và thoát → về trang lượt hiến", true);
  check("Có nút 'Nhập tiếp: Kết luận'", (await staff.locator("a:has-text('Nhập tiếp')").innerText()).includes("Kết luận"));

  // Danh sách chờ duyệt hiện cờ bất thường
  await staff.goto(BASE + "/admin/donations?status=DRAFT");
  const listRow = staff.locator("tr", { hasText: donorName });
  check("Danh sách Chờ duyệt: '1 chỉ số bất thường'", (await listRow.innerText()).includes("1 chỉ số bất thường"), await listRow.innerText());

  // Trang intake: mục Đang nhập dở → mở lại
  await staff.goto(BASE + "/admin/intake");
  await staff.click(`a[href="/admin/intake/${donationId}/conclusion"]`);
  await staff.waitForURL(/\/conclusion$/);
  check("'Đang nhập dở' mở đúng bước Kết luận", true);
  check("Bước 5 cảnh báo xét nghiệm thiếu", (await staff.locator("text=chưa có kết quả").count()) > 0);
  // quay lại bước 4 qua stepper, dữ liệu còn nguyên
  await staff.click("ol >> text=Xét nghiệm");
  await staff.waitForURL(/\/labs$/);
  check("Mở lại bước 5: HIV vẫn là 0.2", (await row(staff, "HIV Ag/Ab").locator("input[name^=num_]").inputValue()) === "0.2");
  check("Mở lại bước 5: HIV vẫn tích MDTĐ + NAT",
    (await row(staff, "HIV Ag/Ab").locator("input[name^=mi_]").isChecked()) && (await row(staff, "HIV Ag/Ab").locator("input[name^=nat_]").isChecked()));
  for (const name of ["HBsAg", "Anti-HCV", "Giang mai (TPHA)"]) {
    const r = row(staff, name);
    await r.locator("input[name^=num_]").fill("0.1");
    await r.locator("label:has-text('Âm tính')").click();
  }
  await row(staff, "Sốt rét").locator("label:has-text('Âm tính')").click();
  check("Người nhập máy tính = nhân viên đang đăng nhập", (await staff.inputValue("#enteredBy")) === "Nhân viên E2E");
  await staff.selectOption("#resultCopierId", { label: doctorName });
  await staff.selectOption("#confirmedBloodGroup", "A");
  await staff.selectOption("#confirmedRh", "POSITIVE");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/conclusion$/);
  check("Đủ xét nghiệm → hết cảnh báo thiếu", (await staff.locator("text=chưa có kết quả").count()) === 0);
  check("Lưu bước 5 không xoá Hb của bước 4: Kết luận vẫn báo chỉ số bất thường", (await staff.locator("text=1 chỉ số nằm ngoài khoảng tham chiếu").count()) > 0);
  check("Tóm tắt có người khám và lấy máu 340 ml", (await staff.locator(`text=${doctorName}`).count()) > 0 && (await staff.locator("text=340 ml").count()) > 0);
  await staff.locator("label:has-text('Không đủ điều kiện')").click();
  await staff.fill("#conclusion", "Hb thấp, hoãn hiến.");
  await staff.fill("#doctorNote", "Bổ sung sắt, khám lại sau 1 tháng.");
  await staff.click("button:has-text('Hoàn tất')");
  await staff.waitForSelector("text=Chọn bác sĩ kết luận >> visible=true");
  check("Chưa chọn bác sĩ kết luận → báo lỗi", (await staff.locator("p.text-destructive:has-text('Chọn bác sĩ kết luận')").count()) > 0);
  const concOpts = await staff.locator("#doctorId option").allInnerTexts();
  check("Danh sách bác sĩ kết luận không có bác sĩ đã tắt", concOpts.includes(doctorName) && !concOpts.includes(doctorOff));
  await staff.selectOption("#doctorId", { label: doctorName });
  await shot(staff, "02-conclusion");
  await staff.click("button:has-text('Hoàn tất')");
  await staff.waitForURL(/completed=1/);
  check("Hoàn tất → trang lượt hiến", true);
  check("Nhân viên không thấy nút Duyệt", (await staff.locator("button:has-text('Duyệt và công bố')").count()) === 0);
  const autoMsg = await staff.locator("[data-auto-publish]").innerText();
  check("Lượt Hb thấp + không đủ điều kiện → báo không tự động duyệt được",
    autoMsg.includes("Không tự động duyệt") && autoMsg.includes("Cao/Thấp") && autoMsg.includes("không đủ điều kiện"), autoMsg);
  await staff.goto(BASE + "/admin/donations?status=DRAFT");
  check("Nhân viên không thấy ô duyệt hàng loạt", (await staff.locator("input[name=ids]").count()) === 0);

  // Admin công bố
  await admin.goto(`${BASE}/admin/donations/${donationId}`);
  await admin.click("button:has-text('Duyệt và công bố')");
  await admin.waitForURL(/published=1/);
  check("Admin công bố", true);
  check("Chi tiết lượt hiến ghi hình thức 'Tính tiền'", (await admin.locator("text=Tính tiền").count()) > 0);
  check("Trang lượt hiến: 'Bác sĩ kết luận' đúng tên", (await admin.locator("[data-testid=doctor-name]").innerText()) === doctorName);
  check("Trang lượt hiến: thẻ Lấy máu 340 ml", (await admin.locator("text=340 ml").count()) > 0);
  check("Trang lượt hiến: HIV ghi phương pháp MDTĐ + NAT", (await admin.locator("text=PP: MDTĐ + NAT").count()) > 0);

  // Duyệt hàng loạt: thu hồi rồi duyệt lại bằng ô tích ở tab Chờ duyệt
  await admin.click("button:has-text('Thu hồi công bố')");
  await admin.waitForURL(/unpublished=1/);
  await admin.goto(BASE + "/admin/donations?status=DRAFT");
  await admin.locator("tr", { hasText: donorName }).locator("input[name=ids]").check();
  check("Duyệt hàng loạt: đếm số lượt đã chọn", (await admin.locator("text=Đã chọn 1 lượt").count()) === 1);
  await admin.click("button:has-text('lượt đã chọn')");
  await admin.waitForURL(/published=1/);
  await admin.waitForSelector("text=Đã duyệt và công bố", { timeout: 10000 }).catch(() => {});
  const bulkMsg = await admin.locator("main [role=status]").allInnerTexts();
  check("Duyệt hàng loạt 1 lượt → báo đã duyệt", bulkMsg.some((x) => x.includes("Đã duyệt và công bố 1 lượt hiến")), admin.url() + " " + bulkMsg.join(" | "));
  check("Lượt đã rời tab Chờ duyệt", (await admin.locator("tr", { hasText: donorName }).count()) === 0);

  // Phiếu in theo lượt hiến: khung Dành cho cán bộ y tế điền sẵn
  const pr0 = await newPage();
  await login(pr0, "admin@lifedrop.local", "Admin@123");
  await pr0.goto(`${BASE}/admin/print/questionnaire?donationId=${donationId}`);
  const med = await pr0.locator("[data-medical]").innerText();
  check("Phiếu in: khung cán bộ y tế điền sẵn cân nặng 52, Hb 110, PLT 250, 340 ml, phản ứng, người khám, người nhập máy",
    med.includes("52") && med.includes("110") && med.includes("250") && med.includes("340") && med.includes("Không phản ứng.") &&
      med.includes(doctorName) && med.includes("Nhân viên E2E"),
    med.replace(/\s+/g, " ").slice(0, 300));
  check("Phiếu in: tích ô Hiến máu được 350 ml", (await pr0.locator("[data-medical] .box:text-is('X')").count()) === 1);
  check("Phiếu in: có mã vạch CCCD", (await pr0.locator(".barcode svg").count()) === 1);
  const stub = await pr0.locator(".sheet").innerText();
  check("Phiếu in: có cuống 'PHIẾU HIẾN MÁU TÌNH NGUYỆN'", stub.includes("PHIẾU HIẾN MÁU TÌNH NGUYỆN"));
  await shot(pr0, "12-print-medical");
  if (!process.env.HEADED) {
    await pr0.emulateMedia({ media: "print" });
    const pdf = await pr0.pdf({ preferCSSPageSize: true });
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    check("Phiếu in theo lượt hiến vừa 1 trang A4", pages === 1, `${pages} trang`);
  }

  // Nhân viên không sửa được lượt đã công bố
  await staff.goto(`${BASE}/admin/intake/${donationId}/labs`);
  check("Nhân viên mở bước nhập của lượt đã công bố → bị chuyển về trang xem", staff.url().endsWith(`/admin/donations/${donationId}`));

  // Chi tiết lượt hiến có thẻ phiếu đăng ký (phiếu giấy)
  await admin.goto(`${BASE}/admin/donations/${donationId}`);
  check("Chi tiết lượt hiến: phiếu 'Nhập từ phiếu giấy'", (await admin.locator("text=Nhập từ phiếu giấy").count()) > 0);

  // Người hiến đăng ký (liên kết hồ sơ) và xem kết quả
  const donor = await newPage();
  await donor.goto(BASE + "/register");
  check("Trang đăng ký không có ô 'Nhóm máu hiếm'", (await donor.locator("#rareBlood").count()) === 0);
  let hidden = 0;
  for (const id of ["landline", "contactAddress", "occupation", "workplace", "medicalHistory"]) hidden += await donor.locator("#" + id).count();
  check("Trang đăng ký đã bỏ ĐT bàn, địa chỉ liên lạc, nghề nghiệp, đơn vị, tiền sử", hidden === 0);
  let shown = 0;
  for (const id of ["fullName", "cccd", "dob", "gender", "phone", "address", "email", "password", "confirmPassword"]) shown += await donor.locator("#" + id).count();
  check("Trang đăng ký có đủ 9 ô cần thiết", shown === 9);
  check("Địa chỉ bắt buộc, email không bắt buộc",
    (await donor.getAttribute("#address", "required")) !== null && (await donor.getAttribute("#email", "required")) === null);
  await shot(donor, "10-register");
  await donor.fill("#fullName", donorName);
  await donor.fill("#cccd", cccd);
  await donor.fill("#dob", "1998-05-20");
  await donor.selectOption("#gender", "FEMALE");
  await donor.fill("#phone", "0911222333");
  await donor.fill("#address", "Số 5 Nguyễn Gia Thiều, Bắc Ninh");
  await donor.fill("#password", "Donor@123");
  await donor.fill("#confirmPassword", "Donor@123");
  await donor.click("button:has-text('Tạo tài khoản')");
  await donor.waitForURL(/registered=1/);
  await donor.fill("#cccd", cccd);
  await donor.fill("#password", "Donor@123");
  await donor.click("button[type=submit]");
  await donor.waitForURL(BASE + "/portal");
  await donor.goto(`${BASE}/portal/profile`);
  check("Người hiến thấy dòng nhóm máu hiếm trong hồ sơ", (await donor.locator(`text=${rareNote}`).count()) > 0);
  await donor.goto(`${BASE}/portal/donations/${donationId}`);
  const hbRow = await row(donor, "Hemoglobin (Hb)").innerText();
  check("Người hiến thấy Hb 110 g/L + tham chiếu + cờ Thấp", hbRow.includes("110") && hbRow.includes("g/L") && hbRow.includes("≥ 120") && hbRow.includes("Thấp"), hbRow.replace(/\s+/g, " "));
  const hivRow = await row(donor, "HIV Ag/Ab").innerText();
  check("Người hiến thấy HIV 0,2 S/CO Âm tính", hivRow.includes("0,2") && hivRow.includes("Âm tính"), hivRow.replace(/\s+/g, " "));
  check("Người hiến thấy phương pháp HIV", hivRow.includes("MDTĐ + NAT"), hivRow.replace(/\s+/g, " "));
  check("Người hiến thấy nhóm máu A+", (await donor.locator("text=A+").count()) > 0);
  check("Người hiến thấy tên bác sĩ kết luận", (await donor.locator("[data-testid=doctor-name]").innerText()) === doctorName);
  await shot(donor, "03-portal-result");

  // Người hiến điền phiếu đăng ký online trước lần hiến sau
  await donor.goto(BASE + "/portal");
  check("Tổng quan nhắc điền phiếu đăng ký", (await donor.locator("text=Điền phiếu đăng ký trước").count()) > 0);
  await donor.click("header nav >> text=Phiếu đăng ký hiến máu");
  await donor.waitForURL(/\/portal\/questionnaire$/);
  check("Phiếu online không còn ô email/ĐT bàn", (await donor.locator("#email").count()) === 0 && (await donor.locator("#landline").count()) === 0);
  await donor.fill("#cccdIssuedPlace", "Cục CS QLHC về TTXH");
  await donor.fill("#contactAddress", "Số 1 Lý Thái Tổ, Bắc Ninh");
  await answerAll(donor, ["q1", "q5a"]);
  check("Chọn 'Có' → hiện 'Cần bác sĩ xem'", await donor.locator("[data-question=q5a] >> text=Cần bác sĩ xem").isVisible());
  await donor.click("button:has-text('Gửi phiếu đăng ký')");
  await donor.waitForSelector("text=Vui lòng tích xác nhận");
  check("Chưa tích cam kết → không gửi được", true);
  await donor.check("#commit");
  await donor.click("button:has-text('Gửi phiếu đăng ký')");
  await donor.waitForURL(/questionnaire=sent/);
  check("Người hiến gửi phiếu online → về Tổng quan có thông báo", await donor.locator("[data-questionnaire-sent]").isVisible());
  await shot(donor, "06-portal-questionnaire");
  await donor.goto(BASE + "/portal");
  check("Tổng quan: 'Đã điền phiếu đăng ký'", (await donor.locator("text=Đã điền phiếu đăng ký hiến máu").count()) > 0);

  // Admin thêm xét nghiệm mới -> xuất hiện ở lượt hiến mới
  await admin.goto(BASE + "/admin/lab-tests");
  const addForm = admin.locator("form").last();
  await addForm.locator("input[name=name]").fill(labName);
  await addForm.locator("select[name=group]").selectOption("HEMATOLOGY");
  await addForm.locator("input[name=unit]").fill("ng/mL");
  await addForm.locator("input[name=refLow]").fill("30");
  await addForm.locator("input[name=refHigh]").fill("400");
  await addForm.locator("button:has-text('Thêm xét nghiệm')").click();
  await admin.waitForSelector(`text=Đã thêm “${labName}”`);
  check("Admin thêm xét nghiệm mới", true);
  await shot(admin, "04-lab-tests");
  await admin.goto(`${BASE}/admin/intake?cccd=${cccd}`);
  check("Chưa đến hạn → có cảnh báo ở bước 1", (await admin.locator("text=Chưa đến ngày được hiến lại").count()) > 0);
  check("Bước 1: 'Đã điền phiếu online'", (await admin.locator("text=Đã điền phiếu online").count()) > 0);

  // In phiếu điền sẵn (kèm câu trả lời online)
  const donorId = (await admin.locator("a:has-text('Xem hồ sơ')").getAttribute("href")).split("/").at(-1);
  const pr = await newPage();
  await login(pr, staffEmail, "Staff@123");
  await pr.goto(`${BASE}/admin/print/questionnaire?donorId=${donorId}`);
  const sheet = await pr.locator(".sheet").innerText();
  check("Phiếu điền sẵn: đầu phiếu BV ĐK Bắc Ninh số 1, họ tên, CCCD, nơi cấp",
    sheet.includes("BỆNH VIỆN ĐA KHOA BẮC NINH SỐ 1") && sheet.includes(donorName.toUpperCase()) && sheet.includes(cccd) && sheet.includes("Cục CS QLHC về TTXH"));
  const fluBoxes = await pr.locator("tr", { hasText: "Bị cúm, ho" }).locator(".box").allInnerTexts();
  check("Phiếu điền sẵn: câu cúm tích ô Có", fluBoxes[0] === "X" && fluBoxes[1] === "", JSON.stringify(fluBoxes));
  await shot(pr, "07-print-prefilled");
  await pr.goto(BASE + "/admin/print/questionnaire");
  const blank = await pr.locator(".sheet").innerText();
  check("Phiếu trắng: có tiêu đề, ô Barcode, không có dấu X",
    blank.includes("PHIẾU ĐĂNG KÝ HIẾN MÁU TÌNH NGUYỆN") && blank.includes("Barcode:") && (await pr.locator(".box:text-is('X')").count()) === 0);
  await shot(pr, "08-print-blank");

  await admin.click("a:has-text('Chọn người này')");
  await admin.waitForURL(/intake\/info/);
  await admin.click("button:has-text('Lưu và tiếp tục')");
  await admin.waitForURL(/questionnaire$/);
  const donation2 = admin.url().split("/").at(-2);
  check("Bước 3: phiếu online đã được gắn", (await admin.locator("text=đã điền phiếu online lúc").count()) > 0);
  check("Bước 3: cảnh báo 2 câu cần chú ý (mọi câu Có)", (await admin.locator("text=2 câu trả lời cần bác sĩ chú ý").count()) > 0);
  check("Bước 3: câu cúm đang chọn Có", await admin.isChecked("[data-question=q5a] input[value=YES]"));
  await shot(admin, "09-intake-questionnaire");
  await admin.click("button:has-text('Lưu và tiếp tục')");
  await admin.waitForURL(/clinical$/);
  await admin.click("button:has-text('Lưu và tiếp tục')");
  await admin.waitForURL(/labs$/);
  check("Xét nghiệm mới hiện ở lượt hiến mới", (await row(admin, labName).count()) === 1);
  await admin.goto(`${BASE}/admin/intake/${donation2}/conclusion`);
  check("Bước Kết luận: 'Phiếu đăng ký: 2 câu cần chú ý'", (await admin.locator("text=Phiếu đăng ký: 2 câu cần chú ý").count()) > 0);
  await donor.goto(BASE + "/portal/questionnaire");
  check("Sau khi nhân viên tiếp nhận, người hiến không còn phiếu chờ", (await donor.locator("text=đang chờ đi hiến").count()) === 0);
  // dọn: tắt xét nghiệm test
  await admin.goto(BASE + "/admin/lab-tests");
  const f = admin.locator("form", { has: admin.locator(`input[value="${labName}"]`) });
  await f.locator("input[name=active]").uncheck();
  await f.locator("button:has-text('Lưu')").click();
  await admin.waitForTimeout(800);

  // Nhóm máu hiếm
  await staff.goto(BASE + "/admin/rare-blood");
  check("Menu 'Nhóm máu hiếm' có cho nhân viên", (await staff.locator("header nav").first().innerText()).includes("Nhóm máu hiếm"));
  check("Trang Nhóm máu hiếm có người vừa đánh dấu", (await staff.locator(`text=${donorName}`).count()) > 0);
  await staff.goto(`${BASE}/admin/rare-blood?q=${encodeURIComponent(rareNote)}`);
  check("Tìm theo loại hiếm ra đúng 1 người", (await staff.locator("tbody tr").count()) === 1 && (await staff.locator(`text=${donorName}`).count()) > 0);
  await shot(staff, "05-rare-blood");
  await staff.goto(`${BASE}/admin/donors?rare=1&q=${encodeURIComponent(donorName)}`);
  check("Lọc 'Chỉ nhóm máu hiếm' ở Người hiến ra người đó", (await staff.locator(`text=${donorName}`).count()) > 0);

  // Báo cáo (chỉ admin)
  const rq = "from=2026-11-01&to=2026-11-30&payment=PAID";
  await admin.goto(`${BASE}/admin/reports?${rq}`);
  check("Admin mở Báo cáo: có biểu đồ theo ngày", (await admin.locator("svg[role=img]").count()) > 0);
  check("Báo cáo lọc Tính tiền có người hiến vừa nhập", (await admin.locator(`text=${donorName}`).count()) > 0);
  await shot(admin, "04-reports");
  const xr = await admin.request.get(`${BASE}/admin/reports/export?${rq}`);
  const ctype = xr.headers()["content-type"] ?? "";
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await xr.body());
  const listText = JSON.stringify(wb.getWorksheet("Danh sách")?.getSheetValues() ?? []);
  check("Xuất Excel: file xlsx có 3 sheet", xr.ok() && ctype.includes("spreadsheetml") && wb.worksheets.length === 3, `${xr.status()} ${ctype}`);
  check("Excel có dòng người hiến + 'Tính tiền'", listText.includes(donorName) && listText.includes("Tính tiền"));
  const sr = await staff.request.get(`${BASE}/admin/reports/export?${rq}`, { maxRedirects: 0 });
  check("Nhân viên tải Excel bị từ chối (403)", sr.status() === 403, String(sr.status()));
  await staff.goto(BASE + "/admin/reports");
  check("Nhân viên vào /admin/reports bị chặn", staff.url().includes("denied=1"));
  check("Nhân viên không thấy menu 'Báo cáo'", !(await staff.locator("nav").first().innerText()).includes("Báo cáo"));

  // Phân quyền
  await donor.goto(BASE + "/admin/intake");
  check("Người hiến vào /admin/intake bị chặn", donor.url().includes("/admin/login"));
  await donor.goto(BASE + "/admin/print/questionnaire");
  check("Người hiến vào trang in phiếu bị chặn", donor.url().includes("/admin/login"));
  await staff.goto(BASE + "/admin/lab-tests");
  check("Nhân viên vào /admin/lab-tests bị chặn", staff.url().includes("denied=1"));
} catch (e) {
  check("Lỗi kịch bản", false, e.message.split("\n")[0]);
  for (const [i, p] of pages.entries()) {
    await shot(p, "fail-" + i).catch(() => {});
    console.log("page", i, p.url());
  }
} finally {
  await browser.close();
}
check("Không có lỗi JS phía client", errors.length === 0, errors.join(" | "));
console.log(results.join("\n"));
process.exitCode = results.some((r) => r.startsWith("FAIL")) ? 1 : 0;
