import type { FormField } from "./event-types";

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;

export type Answers = Record<string, string | string[]>;

/** Returns a map of field key -> error message. Mirrors the server-side checks in register_for_event. */
export function validateAnswers(fields: FormField[], answers: Answers): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const raw = answers[f.key];
    const v = Array.isArray(raw) ? (raw.length ? "x" : "") : (raw ?? "").trim();
    if (f.required && !v) { errors[f.key] = `${f.label} is required`; continue; }
    if (!v || Array.isArray(raw)) continue;
    if (f.type === "email" && !EMAIL_RE.test(v)) errors[f.key] = "Enter a valid email address";
    else if (f.type === "phone" && !PHONE_RE.test(v)) errors[f.key] = "Enter a valid phone number";
    else if (f.type === "number") {
      const n = Number(v);
      if (Number.isNaN(n)) errors[f.key] = "Enter a number";
      else if (f.validation.min != null && n < f.validation.min) errors[f.key] = `Must be at least ${f.validation.min}`;
      else if (f.validation.max != null && n > f.validation.max) errors[f.key] = `Must be at most ${f.validation.max}`;
    } else if ((f.type === "text" || f.type === "textarea")) {
      if (f.validation.min != null && v.length < f.validation.min) errors[f.key] = `At least ${f.validation.min} characters`;
      else if (f.validation.max != null && v.length > f.validation.max) errors[f.key] = `At most ${f.validation.max} characters`;
      else if (v.length > 2000) errors[f.key] = "Too long";
    }
  }
  return errors;
}
