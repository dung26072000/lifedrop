import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { Alert } from "@/components/ui";
import { DonorLoginForm } from "./form";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; reset?: string }>;
}) {
  const sp = await searchParams;
  return (
    <AuthShell
      title="Đăng nhập người hiến"
      description="Dùng số CCCD và mật khẩu của bạn."
      footer={
        <>
          Chưa có tài khoản?{" "}
          <Link href="/register" className="inline-block py-2 font-medium text-primary hover:underline">
            Đăng ký
          </Link>
        </>
      }
    >
      {sp.registered && (
        <Alert variant="success" className="mb-4">
          Tạo tài khoản thành công. Mời bạn đăng nhập.
        </Alert>
      )}
      {sp.reset && (
        <Alert variant="success" className="mb-4">
          Đã đặt lại mật khẩu. Mời bạn đăng nhập.
        </Alert>
      )}
      <DonorLoginForm />
    </AuthShell>
  );
}
