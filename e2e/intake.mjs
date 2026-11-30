/**
 * Kiểm thử end-to-end luồng nhập lượt hiến chia bước + xét nghiệm có chỉ số.
 * Yêu cầu: server đang chạy ở http://localhost:3100, DB đã seed, có Google Chrome.
 * Chạy: npm run test:e2e   (thêm HEADED=1 để xem trên cửa sổ Chrome)
 */
import { chromium } from "playwright-core";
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

  // Nhân viên: menu Nhập lượt hiến -> CCCD mới -> tạo nhanh
  const staff = await newPage();
  await login(staff, staffEmail, "Staff@123");
  const nav = await staff.locator("header nav").first().innerText();
  check("Menu có 'Nhập lượt hiến'", nav.includes("Nhập lượt hiến"));
  check("Nhân viên không thấy menu 'Xét nghiệm'", !nav.includes("Xét nghiệm"));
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
  await staff.click("button:has-text('Tạo hồ sơ và tiếp tục')");
  await staff.waitForURL(/\/admin\/intake\/info\?donorId=/);
  check("Tạo nhanh xong → sang bước 2", true);

  // Bước 2
  await staff.selectOption("#donationTypeId", { label: "Máu toàn phần (120 ngày)" });
  await staff.fill("#donatedAt", "2026-11-25");
  await staff.fill("#location", "Điểm hiến E2E");
  await staff.fill("#volumeMl", "350");
  check("Xem trước ngày hiến lại 25/03/2027", (await staff.locator("text=25/03/2027").count()) > 0);
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/admin\/intake\/[^/]+\/clinical$/);
  const donationId = staff.url().split("/").at(-2);
  check("Bước 2 lưu → tạo lượt hiến, sang bước 3", !!donationId);

  // Bước 3: lỗi huyết áp rồi sửa
  await staff.fill("#weightKg", "52");
  await staff.fill("#pulse", "80");
  await staff.fill("#bpSystolic", "110");
  await staff.fill("#bpDiastolic", "120");
  await staff.fill("#temperature", "36.7");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForSelector("text=Huyết áp tâm trương phải nhỏ hơn tâm thu");
  check("Bước 3 báo lỗi huyết áp, giữ giá trị", (await staff.inputValue("#weightKg")) === "52");
  await staff.fill("#bpDiastolic", "70");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/labs$/);

  // Bước 4: nhập một phần, cờ Thấp cho Hb nữ 110
  const hb = row(staff, "Hemoglobin (Hb)");
  check("Tham chiếu Hb cho nữ là ≥ 120", (await hb.innerText()).includes("≥ 120"));
  await hb.locator("input[name^=num_]").fill("110");
  check("Hb 110 → cờ Thấp ngay khi gõ", (await hb.locator("text=Thấp").count()) > 0);
  const hiv = row(staff, "HIV Ag/Ab");
  await hiv.locator("input[name^=num_]").fill("0,2");
  await hiv.locator("label:has-text('Âm tính')").click();
  check("HIV 0,2 S/CO + Âm tính → Bình thường", (await hiv.locator("text=Bình thường").count()) > 0);
  await row(staff, "Tiểu cầu (PLT)").locator("input[name^=num_]").fill("abc");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForSelector("text=Có chỉ số không hợp lệ");
  check("Chỉ số không phải số → báo lỗi, giữ dữ liệu", (await hb.locator("input[name^=num_]").inputValue()) === "110");
  await row(staff, "Tiểu cầu (PLT)").locator("input[name^=num_]").fill("250");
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
  check("Mở lại bước 4: Hb vẫn là 110", (await row(staff, "Hemoglobin (Hb)").locator("input[name^=num_]").inputValue()) === "110");
  for (const name of ["HBsAg", "Anti-HCV", "Giang mai (TPHA)"]) {
    const r = row(staff, name);
    await r.locator("input[name^=num_]").fill("0.1");
    await r.locator("label:has-text('Âm tính')").click();
  }
  for (const name of ["HBsAg test nhanh", "Sốt rét", "NAT (HIV/HBV/HCV)", "Kháng thể bất thường"]) {
    await row(staff, name).locator("label:has-text('Âm tính')").click();
  }
  for (const [name, v] of [["Hồng cầu (RBC)", "4.5"], ["Bạch cầu (WBC)", "6.2"], ["Hematocrit (Hct)", "38"]]) {
    await row(staff, name).locator("input[name^=num_]").fill(v);
  }
  await staff.selectOption("#confirmedBloodGroup", "A");
  await staff.selectOption("#confirmedRh", "POSITIVE");
  await staff.click("button:has-text('Lưu và tiếp tục')");
  await staff.waitForURL(/\/conclusion$/);
  check("Đủ xét nghiệm → hết cảnh báo thiếu", (await staff.locator("text=chưa có kết quả").count()) === 0);
  await staff.locator("label:has-text('Không đủ điều kiện')").click();
  await staff.fill("#conclusion", "Hb thấp, hoãn hiến.");
  await staff.fill("#doctorNote", "Bổ sung sắt, khám lại sau 1 tháng.");
  await shot(staff, "02-conclusion");
  await staff.click("button:has-text('Hoàn tất')");
  await staff.waitForURL(/completed=1/);
  check("Hoàn tất → trang lượt hiến", true);
  check("Nhân viên không thấy nút Duyệt", (await staff.locator("button:has-text('Duyệt và công bố')").count()) === 0);

  // Admin công bố
  await admin.goto(`${BASE}/admin/donations/${donationId}`);
  await admin.click("button:has-text('Duyệt và công bố')");
  await admin.waitForURL(/published=1/);
  check("Admin công bố", true);

  // Nhân viên không sửa được lượt đã công bố
  await staff.goto(`${BASE}/admin/intake/${donationId}/labs`);
  check("Nhân viên mở bước nhập của lượt đã công bố → bị chuyển về trang xem", staff.url().endsWith(`/admin/donations/${donationId}`));

  // Người hiến đăng ký (liên kết hồ sơ) và xem kết quả
  const donor = await newPage();
  await donor.goto(BASE + "/register");
  await donor.fill("#fullName", donorName);
  await donor.fill("#cccd", cccd);
  await donor.fill("#dob", "1998-05-20");
  await donor.selectOption("#gender", "FEMALE");
  await donor.fill("#phone", "0911222333");
  await donor.fill("#password", "Donor@123");
  await donor.fill("#confirmPassword", "Donor@123");
  await donor.click("button:has-text('Tạo tài khoản')");
  await donor.waitForURL(/registered=1/);
  await donor.fill("#cccd", cccd);
  await donor.fill("#password", "Donor@123");
  await donor.click("button[type=submit]");
  await donor.waitForURL(BASE + "/portal");
  await donor.goto(`${BASE}/portal/donations/${donationId}`);
  const hbRow = await row(donor, "Hemoglobin (Hb)").innerText();
  check("Người hiến thấy Hb 110 g/L + tham chiếu + cờ Thấp", hbRow.includes("110") && hbRow.includes("g/L") && hbRow.includes("≥ 120") && hbRow.includes("Thấp"), hbRow.replace(/\s+/g, " "));
  const hivRow = await row(donor, "HIV Ag/Ab").innerText();
  check("Người hiến thấy HIV 0,2 S/CO Âm tính", hivRow.includes("0,2") && hivRow.includes("Âm tính"), hivRow.replace(/\s+/g, " "));
  check("Người hiến thấy nhóm máu A+", (await donor.locator("text=A+").count()) > 0);
  await shot(donor, "03-portal-result");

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
  await admin.click("a:has-text('Chọn người này')");
  await admin.waitForURL(/intake\/info/);
  await admin.click("button:has-text('Lưu và tiếp tục')");
  await admin.waitForURL(/clinical$/);
  await admin.click("button:has-text('Lưu và tiếp tục')");
  await admin.waitForURL(/labs$/);
  check("Xét nghiệm mới hiện ở lượt hiến mới", (await row(admin, labName).count()) === 1);
  // dọn: tắt xét nghiệm test
  await admin.goto(BASE + "/admin/lab-tests");
  const f = admin.locator("form", { has: admin.locator(`input[value="${labName}"]`) });
  await f.locator("input[name=active]").uncheck();
  await f.locator("button:has-text('Lưu')").click();
  await admin.waitForTimeout(800);

  // Phân quyền
  await donor.goto(BASE + "/admin/intake");
  check("Người hiến vào /admin/intake bị chặn", donor.url().includes("/admin/login"));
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
