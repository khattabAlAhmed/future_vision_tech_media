// The contact form's pure rules (spec 0016): what a valid request is, and
// what counts as spam. No I/O here; the server action does that.

export const interests = ["built", "seen", "both", "unsure"] as const;
export type Interest = (typeof interests)[number];

export type LeadField =
  | "name"
  | "contact"
  | "email"
  | "phone"
  | "company"
  | "interest"
  | "message"
  | "consent";

/** Why a field is invalid; the dictionary turns each code into words. */
export type LeadError =
  | "required"
  | "tooShort"
  | "tooLong"
  | "invalidEmail"
  | "invalidPhone"
  | "oneOfEmailOrPhone";

export interface Lead {
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  interest: Interest;
  message: string;
}

export type ParseResult =
  | { ok: true; lead: Lead }
  | { ok: false; errors: Partial<Record<LeadField, LeadError>> };

export const limits = {
  name: { min: 2, max: 80 },
  company: { max: 120 },
  message: { min: 20, max: 2000 },
  email: { max: 254 },
} as const;

/** The minimum time between the first focus and sending, in ms. */
export const minFillMs = 3000;

const text = (value: FormDataEntryValue | null | undefined): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

// The message keeps its line breaks; only runs of spaces are folded.
const longText = (value: FormDataEntryValue | null | undefined): string =>
  typeof value === "string"
    ? value
        .replace(/\r\n?/g, "\n")
        .replace(/[^\S\n]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    : "";

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** International digits, spaces and dashes allowed: 8 to 15 digits. */
export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s\-().]/g, "").replace(/^00/, "+");
  return /^\+?[0-9]{8,15}$/.test(compact) ? compact : null;
}

/** Reads and checks the form's fields. Values are trimmed; empty optional fields are null. */
export function parseLead(form: FormData): ParseResult {
  const errors: Partial<Record<LeadField, LeadError>> = {};
  const name = text(form.get("name"));
  const emailInput = text(form.get("email"));
  const phoneInput = text(form.get("phone"));
  const company = text(form.get("company"));
  const interest = text(form.get("interest"));
  const message = longText(form.get("message"));
  const consent = form.get("consent");

  if (!name) errors.name = "required";
  else if (name.length < limits.name.min) errors.name = "tooShort";
  else if (name.length > limits.name.max) errors.name = "tooLong";

  let email: string | null = null;
  if (emailInput) {
    if (emailInput.length > limits.email.max || !emailShape.test(emailInput)) {
      errors.email = "invalidEmail";
    } else {
      email = emailInput.toLowerCase();
    }
  }
  let phone: string | null = null;
  if (phoneInput) {
    phone = normalizePhone(phoneInput);
    if (!phone) errors.phone = "invalidPhone";
  }
  if (!emailInput && !phoneInput) errors.contact = "oneOfEmailOrPhone";

  if (company.length > limits.company.max) errors.company = "tooLong";

  if (!interests.includes(interest as Interest)) errors.interest = "required";

  if (!message) errors.message = "required";
  else if (message.length < limits.message.min) errors.message = "tooShort";
  else if (message.length > limits.message.max) errors.message = "tooLong";

  if (consent !== "on" && consent !== "true") errors.consent = "required";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    lead: {
      name,
      email,
      phone,
      company: company || null,
      interest: interest as Interest,
      message,
    },
  };
}

/**
 * Whether a request looks automated: the hidden honeypot is filled, or it
 * was sent within `minFillMs` of the first focus. A missing stamp (no
 * JavaScript) is not spam on its own.
 */
export function looksAutomated(form: FormData, now: number): boolean {
  if (text(form.get("website"))) return true;
  const started = Number(text(form.get("startedAt")));
  if (Number.isFinite(started) && started > 0) {
    const elapsed = now - started;
    if (elapsed >= 0 && elapsed < minFillMs) return true;
  }
  return false;
}

/** The short reference shown to the visitor and in the team email. */
export const leadReference = (id: string): string =>
  id.replace(/-/g, "").slice(0, 8).toUpperCase();
