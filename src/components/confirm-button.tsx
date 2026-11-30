"use client";

import { SubmitButton } from "@/components/submit-button";

/** Nút submit hỏi xác nhận trước khi gửi form. */
export function ConfirmSubmit({
  message,
  ...props
}: React.ComponentProps<typeof SubmitButton> & { message: string }) {
  return (
    <SubmitButton
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    />
  );
}
