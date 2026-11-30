/**
 * Demo trực quan: mở Chrome, đi qua 5 bước nhập lượt hiến cho một người hiến mẫu.
 * Chạy: node e2e/demo.mjs   (server phải đang chạy ở cổng 3100). Cửa sổ giữ mở tới khi bạn đóng.
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: false,
  slowMo: 300,
  args: ["--start-maximized"],
});
const ctx = await browser.newContext({ viewport: null });
const page = await ctx.newPage();
page.on("dialog", (d) => d.accept());
const pause = (ms) => page.waitForTimeout(ms);
const show = async (sel) => {
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  await pause(700);
};
const row = (name) => page.locator("tr", { has: page.locator(`td:text-is("${name}")`) });

const cccd = "0012" + String(Date.now()).slice(-8);

await page.goto(BASE + "/admin/login");
await page.fill("#email", "admin@lifedrop.local");
await page.fill("#password", "Admin@123");
await page.click("button[type=submit]");
await page.waitForURL(BASE + "/admin");
await pause(1500);

// Bước 1
await page.click("header nav >> text=Nhập lượt hiến");
await page.waitForURL(/\/admin\/intake$/);
await pause(1000);
await page.type("input[name=cccd]", cccd, { delay: 60 });
await page.click("button:has-text('Tìm')");
await page.waitForSelector("text=Chưa có hồ sơ");
await pause(1000);
await page.type("#fullName", "Nguyễn Văn Mẫu", { delay: 40 });
await page.fill("#dob", "1990-08-15");
await page.selectOption("#gender", "MALE");
await page.type("#phone", "0987000111", { delay: 40 });
await page.click("button:has-text('Tạo hồ sơ và tiếp tục')");

// Bước 2
await page.waitForURL(/intake\/info/);
await pause(1200);
await page.selectOption("#donationTypeId", { label: "Máu toàn phần (120 ngày)" });
await page.type("#location", "Điểm hiến máu demo", { delay: 30 });
await page.fill("#volumeMl", "350");
await pause(1000);
await page.click("button:has-text('Lưu và tiếp tục')");

// Bước 3
await page.waitForURL(/clinical$/);
await pause(1000);
await page.fill("#weightKg", "65");
await page.fill("#pulse", "76");
await page.fill("#bpSystolic", "120");
await page.fill("#bpDiastolic", "78");
await page.fill("#temperature", "36.6");
await page.type("#generalHealth", "Tỉnh táo, không có triệu chứng bất thường", { delay: 25 });
await pause(800);
await page.click("button:has-text('Lưu và tiếp tục')");

// Bước 4
await page.waitForURL(/labs$/);
await pause(1200);
await page.selectOption("#confirmedBloodGroup", "O");
await page.selectOption("#confirmedRh", "POSITIVE");
await row("Hemoglobin (Hb)").locator("input[name^=num_]").type("142", { delay: 80 });
await row("HBsAg test nhanh").locator("label:has-text('Âm tính')").click();
await show("text=Huyết học");
for (const [name, v] of [["Hồng cầu (RBC)", "4.9"], ["Bạch cầu (WBC)", "7.1"], ["Tiểu cầu (PLT)", "260"], ["Hematocrit (Hct)", "44"]]) {
  await row(name).locator("input[name^=num_]").type(v, { delay: 80 });
}
await show("text=Sàng lọc sau hiến");
for (const [name, v] of [["HIV Ag/Ab", "0.15"], ["HBsAg", "0.32"], ["Anti-HCV", "0.08"], ["Giang mai (TPHA)", "0.21"]]) {
  await row(name).locator("input[name^=num_]").type(v, { delay: 80 });
  await row(name).locator("label:has-text('Âm tính')").click();
}
for (const name of ["Sốt rét", "NAT (HIV/HBV/HCV)", "Kháng thể bất thường"]) {
  await row(name).locator("label:has-text('Âm tính')").click();
}
await pause(1500);
await page.click("button:has-text('Lưu và tiếp tục')");

// Bước 5
await page.waitForURL(/conclusion$/);
await pause(2000);
await show("text=Kết luận của bác sĩ");
await page.locator("label:has-text('Đủ điều kiện')").first().click();
await page.type("#conclusion", "Đủ sức khoẻ, các xét nghiệm trong giới hạn bình thường.", { delay: 20 });
await page.type("#doctorNote", "Uống nhiều nước, nghỉ ngơi 15 phút sau hiến.", { delay: 20 });
await pause(1200);
await page.click("button:has-text('Hoàn tất')");
await page.waitForURL(/completed=1/);
await pause(2500);

console.log("DEMO_DONE " + page.url());
await new Promise((resolve) => browser.on("disconnected", resolve));
