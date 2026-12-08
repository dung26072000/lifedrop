import Link from "next/link";
import { HeartPulse, ShieldCheck } from "lucide-react";
import { HospitalLogo, Logo } from "@/components/auth-shell";
import { buttonVariants } from "@/components/ui";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_top,oklch(0.95_0.03_25),transparent_60%)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Logo />
        <Link href="/admin/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Dành cho nhân viên
        </Link>
      </header>
      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-20">
        <HospitalLogo className="mb-8 h-auto w-56 max-w-full sm:w-64" />
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Theo dõi kết quả hiến máu và ngày được hiến tiếp theo
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Đăng nhập bằng số CCCD để xem kết quả khám, xét nghiệm sàng lọc của từng lần hiến.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className={buttonVariants({ size: "lg" })}>
            <HeartPulse /> Đăng nhập người hiến
          </Link>
          <Link href="/register" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Tạo tài khoản
          </Link>
        </div>
        <p className="mt-10 flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-4" /> Kết quả chỉ hiển thị sau khi được cơ sở y tế duyệt.
        </p>
      </section>
    </main>
  );
}
