import nodemailer from "nodemailer";

export async function sendMail(to: string, subject: string, html: string, text: string) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    console.log(`\n[mail:dev] Chưa cấu hình SMTP. Email tới ${to}\nTiêu đề: ${subject}\n${text}\n`);
    return;
  }
  const transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  await transporter.sendMail({ from: process.env.SMTP_FROM, to, subject, html, text });
}
