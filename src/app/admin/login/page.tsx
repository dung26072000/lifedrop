import { AuthShell } from "@/components/auth-shell";
import { StaffLoginForm } from "./form";

export const metadata = { title: "Đăng nhập quản trị" };

export default function AdminLoginPage() {
  return (
    <AuthShell title="Đăng nhập quản trị" description="Dành cho quản trị viên và nhân viên y tế.">
      <StaffLoginForm />
    </AuthShell>
  );
}
