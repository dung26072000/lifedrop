/** Chạy một lần khi server Next.js khởi động. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { runAutoPublish } = await import("@/lib/auto-publish");
  const tick = () =>
    runAutoPublish()
      .then((n) => {
        if (n) console.log(`[auto-publish] Đã tự động duyệt ${n} lượt hiến`);
      })
      .catch((e) => console.error("[auto-publish]", e));
  // Kiểm tra lượt hiến đến hạn tự động duyệt mỗi 5 phút
  setTimeout(tick, 10_000);
  setInterval(tick, 5 * 60 * 1000);
}
