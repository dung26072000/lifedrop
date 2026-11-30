import type { ZodError } from "zod";

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  /** Giá trị đã nhập, trả về khi lỗi để form không bị xoá trắng (React 19 reset form sau action). */
  values?: Record<string, string>;
};

/** key cho <form>: đổi mỗi lần action trả về values. */
export function formKey(state: FormState) {
  return state.values?.__key ?? "initial";
}

export function zodErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function formToObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string" && !k.startsWith("$ACTION")) obj[k] = v;
  }
  return obj;
}

/** Giá trị form để trả lại khi lỗi (bỏ các trường mật khẩu). */
export function safeValues(formData: FormData): Record<string, string> {
  const obj = formToObject(formData);
  for (const k of Object.keys(obj)) if (/password/i.test(k)) delete obj[k];
  // Mỗi lần trả lỗi là một key mới: form remount để cả <select> nhận lại giá trị đã nhập.
  obj.__key = String(Date.now());
  return obj;
}
