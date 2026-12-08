import { LogOut } from "lucide-react";
import { Logo } from "@/components/auth-shell";
import { Button } from "@/components/ui";
import { NavLinks, type NavItem } from "@/components/nav-links";

export function AppShell({
  home,
  nav,
  userName,
  userMeta,
  logoutAction,
  children,
}: {
  home: string;
  nav: NavItem[];
  userName: string;
  userMeta?: string;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  // Menu dài (khu quản trị) thì luôn đặt ở hàng riêng bên dưới để không tràn ngang.
  const twoRows = nav.length > 5;
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Logo href={home} />
          {!twoRows && <NavLinks items={nav} />}
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium whitespace-nowrap">{userName}</p>
              {userMeta && <p className="text-xs text-muted-foreground">{userMeta}</p>}
            </div>
            <form action={logoutAction}>
              <Button variant="ghost" size="icon" title="Đăng xuất" aria-label="Đăng xuất">
                <LogOut />
              </Button>
            </form>
          </div>
        </div>
        <div className={twoRows ? "border-t" : "border-t md:hidden"}>
          <div className="mx-auto max-w-6xl">
            {/* Cuộn ngang trên điện thoại (khung cuộn nằm trong NavLinks) */}
            <NavLinks items={nav} mobile />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
