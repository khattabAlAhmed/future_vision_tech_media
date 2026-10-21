// Contact links built from the site settings numbers and email (spec 0008,
// AC-11). Pure: the caller skips a missing value, so no link is ever empty.

/** A `wa.me` link: the number's digits only, plus the prefilled text when given. */
export function whatsappHref(number: string, message?: string): string {
  const base = `https://wa.me/${number.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** A `tel:` link: the digits, keeping one leading `+` (spec 0009, AC-13). */
export function telHref(phone: string): string {
  const trimmed = phone.trim();
  const plus = trimmed.startsWith("+") ? "+" : "";
  return `tel:${plus}${trimmed.replace(/\D/g, "")}`;
}

/** A `mailto:` link, plus the prefilled subject when given. */
export function mailtoHref(email: string, subject?: string): string {
  const base = `mailto:${email.trim()}`;
  return subject ? `${base}?subject=${encodeURIComponent(subject)}` : base;
}
