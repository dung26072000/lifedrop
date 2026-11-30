"use client";

import Link from "next/link";
import { useFormStatus } from "react-dom";
import { ArrowLeft, ArrowRight, Check, Loader2, Save } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui";

/** Thanh nút cuối mỗi bước: Quay lại (không lưu) · Lưu và thoát · Lưu và tiếp tục. */
export function StepButtons({ backHref, last = false }: { backHref?: string; last?: boolean }) {
  const { pending, data } = useFormStatus();
  const pendingIntent = pending ? data?.get("intent") : null;
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur">
      {backHref && (
        <Link href={backHref} className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft /> Quay lại
        </Link>
      )}
      <div className="ml-auto flex gap-2">
        <Button type="submit" name="intent" value="exit" variant="outline" disabled={pending}>
          {pendingIntent === "exit" ? <Loader2 className="animate-spin" /> : <Save />}
          Lưu và thoát
        </Button>
        <Button type="submit" name="intent" value="next" disabled={pending}>
          {pendingIntent === "next" && <Loader2 className="animate-spin" />}
          {last ? (
            <>
              Hoàn tất <Check />
            </>
          ) : (
            <>
              Lưu và tiếp tục {pendingIntent !== "next" && <ArrowRight />}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
