import Link from "next/link";
import { Droplet } from "lucide-react";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Droplet className="size-4" fill="currentColor" />
      </span>
      LifeDrop
    </Link>
  );
}

/** Logo đầy đủ của bệnh viện (public/logo-bv.png, 640×357). */
export function HospitalLogo({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-bv.png"
      alt="Bệnh viện Đa khoa Bắc Ninh số 1"
      width={640}
      height={357}
      className={className ?? "h-auto w-52 max-w-full"}
    />
  );
}

export function AuthShell({
  title,
  description,
  children,
  footer,
  wide,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,oklch(0.95_0.03_25),transparent_60%)] px-4 py-10">
      <div className={wide ? "w-full max-w-2xl" : "w-full max-w-sm"}>
        <div className="mb-6 flex flex-col items-center gap-3">
          <HospitalLogo />
          <Logo />
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-xl font-semibold">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          <div className="mt-5">{children}</div>
        </div>
        {footer && <div className="mt-4 text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
    </main>
  );
}
