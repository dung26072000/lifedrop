import { AppShell } from "@/components/app-shell";
import { logout } from "@/app/(auth)/actions";
import { ROLE_LABEL } from "@/lib/labels";
import { requireStaff } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const nav = [
    { href: "/admin", label: "Tổng quan", exact: true },
    { href: "/admin/intake", label: "Nhập lượt hiến" },
    { href: "/admin/donors", label: "Người hiến" },
    { href: "/admin/donations", label: "Lượt hiến" },
    { href: "/admin/due", label: "Đến hạn hiến lại" },
    { href: "/admin/rare-blood", label: "Nhóm máu hiếm" },
    ...(staff.role === "ADMIN"
      ? [
          { href: "/admin/reports", label: "Báo cáo" },
          { href: "/admin/lab-tests", label: "Xét nghiệm" },
          { href: "/admin/donation-types", label: "Loại hiến" },
          { href: "/admin/doctors", label: "Bác sĩ" },
          { href: "/admin/staff", label: "Tài khoản" },
        ]
      : []),
  ];
  return (
    <AppShell
      home="/admin"
      nav={nav}
      userName={staff.name}
      userMeta={ROLE_LABEL[staff.role]}
      logoutAction={async () => {
        "use server";
        await logout("/admin/login");
      }}
    >
      {children}
    </AppShell>
  );
}
