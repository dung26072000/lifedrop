"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { ConfirmSubmit } from "@/components/confirm-button";
import { publishDonations } from "./actions";

export const BULK_FORM_ID = "bulk-publish";

const boxes = () =>
  Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="ids"][form="${BULK_FORM_ID}"]:not(:disabled)`));

/** Ô "Chọn tất cả" ở đầu cột (chỉ chọn các lượt đã nhập xong trên trang này). */
export function SelectAllBox() {
  return (
    <input
      type="checkbox"
      aria-label="Chọn tất cả lượt đã nhập xong"
      className="size-4 accent-[var(--primary)]"
      onChange={(e) => {
        for (const b of boxes()) b.checked = e.target.checked;
        document.dispatchEvent(new Event("bulk-change"));
      }}
    />
  );
}

/** Ô chọn một lượt hiến; lượt chưa xong bước Kết luận bị khoá. */
export function RowBox({ id, disabled }: { id: string; disabled: boolean }) {
  return (
    <input
      type="checkbox"
      name="ids"
      value={id}
      form={BULK_FORM_ID}
      disabled={disabled}
      title={disabled ? "Chưa nhập xong bước Kết luận" : undefined}
      aria-label="Chọn lượt hiến để duyệt"
      className="size-4 accent-[var(--primary)] disabled:opacity-30"
      onChange={() => document.dispatchEvent(new Event("bulk-change"))}
    />
  );
}

/** Thanh duyệt hàng loạt (chỉ Quản trị, tab Chờ duyệt). */
export function BulkPublishBar() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const update = () => setN(boxes().filter((b) => b.checked).length);
    document.addEventListener("bulk-change", update);
    return () => document.removeEventListener("bulk-change", update);
  }, []);
  return (
    <form id={BULK_FORM_ID} action={publishDonations} className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-muted-foreground">
        {n ? `Đã chọn ${n} lượt` : "Tích chọn các lượt đã nhập xong để duyệt cùng lúc"}
      </span>
      <ConfirmSubmit
        disabled={n === 0}
        message={`Duyệt và công bố ${n} lượt hiến đã chọn? Người hiến sẽ xem được kết quả ngay.`}
        pendingText="Đang duyệt…"
      >
        <Send /> Duyệt {n || ""} lượt đã chọn
      </ConfirmSubmit>
    </form>
  );
}
