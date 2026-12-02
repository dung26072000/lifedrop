import { AppShell } from "@/components/app-shell";
import { logout } from "@/app/(auth)/actions";
import { requireDonor } from "@/lib/session";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const donor = await requireDonor();
  return (
    <AppShell
      home="/portal"
      nav={[
        { href: "/portal", label: "Tổng quan", exact: true },
        { href: "/portal/questionnaire", label: "Phiếu đăng ký hiến máu" },
        { href: "/portal/donations", label: "Lịch sử hiến máu" },
        { href: "/portal/profile", label: "Hồ sơ" },
      ]}
      userName={donor.fullName}
      userMeta={`CCCD ${donor.cccd}`}
      logoutAction={async () => {
        "use server";
        await logout("/login");
      }}
    >
      {children}
    </AppShell>
  );
}
