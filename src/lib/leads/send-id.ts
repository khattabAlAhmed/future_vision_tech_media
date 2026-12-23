import type { LeadField } from "./parse";

// What links a repeated send to the first one (spec 0016, AC-8 to AC-12).
// Pure: the browser keeps the last send, the server only reads the id.

/** The last send from this page: its id, and the text it was made for. */
export interface Send {
  id: string;
  content: string;
}

const fields: (Exclude<LeadField, "contact"> | "edition")[] = [
  "edition",
  "name",
  "email",
  "phone",
  "company",
  "interest",
  "message",
  "consent",
];

/**
 * The id for this send: the last one while the request is unchanged, so a
 * retry is known as a retry, and a new one once any field was edited.
 */
export function nextSend(
  previous: Send | null,
  form: FormData,
  makeId: () => string,
): Send {
  const content = JSON.stringify(fields.map((name) => form.get(name)));
  return previous?.content === content ? previous : { id: makeId(), content };
}

const uuidShape =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * The send id as a lower case UUID. Anything else, or nothing (no
 * JavaScript), is no id: the request is then stored on its own.
 */
export function readSendId(form: FormData): string | null {
  const value = form.get("sendId");
  if (typeof value !== "string" || value.length !== 36) return null;
  const id = value.toLowerCase();
  return uuidShape.test(id) ? id : null;
}
