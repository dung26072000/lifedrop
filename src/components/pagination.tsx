import Link from "next/link";
import { buttonVariants } from "@/components/ui";
import { cn } from "@/lib/utils";

export const PAGE_SIZE = 20;

export function Pagination({
  page,
  total,
  makeHref,
}: {
  page: number;
  total: number;
  makeHref: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const btn = (p: number, label: string, disabled: boolean) =>
    disabled ? (
      <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-50")}>
        {label}
      </span>
    ) : (
      <Link href={makeHref(p)} className={buttonVariants({ variant: "outline", size: "sm" })}>
        {label}
      </Link>
    );
  return (
    <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
      <span>
        Trang {page}/{pages} · {total} bản ghi
      </span>
      <div className="flex gap-2">
        {btn(page - 1, "Trước", page <= 1)}
        {btn(page + 1, "Sau", page >= pages)}
      </div>
    </div>
  );
}

export function pageFrom(value?: string) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
