"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; exact?: boolean };

export function NavLinks({ items, mobile }: { items: NavItem[]; mobile?: boolean }) {
  const pathname = usePathname();
  const scroller = useRef<HTMLDivElement>(null);
  // Mép trái/phải còn mục bị che (để làm mờ dần, báo người dùng vuốt ngang)
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () =>
      setMore({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    // Đưa mục đang chọn vào giữa khi mở trang
    el.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  const links = items.map((item) => {
    const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "rounded-md px-3 py-1.5 text-sm whitespace-nowrap transition-colors",
          mobile && "py-2",
          active
            ? "bg-primary/10 font-medium text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        {item.label}
      </Link>
    );
  });

  if (!mobile) return <nav className="hidden gap-1 md:flex">{links}</nav>;

  const fade = [more.left && "transparent, black 32px", more.right ? "black calc(100% - 48px), transparent" : "black"]
    .filter(Boolean)
    .join(", ");
  return (
    <div
      ref={scroller}
      className="overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={more.left || more.right ? { maskImage: `linear-gradient(to right, ${fade})`, WebkitMaskImage: `linear-gradient(to right, ${fade})` } : undefined}
    >
      <nav className="flex w-max gap-1 py-1">{links}</nav>
    </div>
  );
}
