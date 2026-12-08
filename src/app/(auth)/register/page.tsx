import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "./form";

export const metadata = { title: "Đăng ký" };

export default function RegisterPage() {
  return (
    <AuthShell
      wide
      title="Tạo tài khoản người hiến"
      description="Nếu bạn đã từng hiến máu tại cơ sở, hãy nhập đúng CCCD, số điện thoại và ngày sinh đã khai để liên kết với hồ sơ có sẵn."
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link href="/login" className="inline-block py-2 font-medium text-primary hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
