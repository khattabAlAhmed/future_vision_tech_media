import type { LeadState } from "./handle";
import { interests, type Interest } from "./parse";

// What the contact form keeps between sends (spec 0016, AC-2): the state
// from `handleLead`, plus the visitor's own values when the form shows
// again, so nothing they typed is lost, with or without JavaScript.

export interface LeadValues {
  name: string;
  email: string;
  phone: string;
  company: string;
  interest: Interest | "";
  message: string;
  consent: boolean;
}

export type ContactFormState = LeadState & { values?: LeadValues };

export const emptyLeadValues: LeadValues = {
  name: "",
  email: "",
  phone: "",
  company: "",
  interest: "",
  message: "",
  consent: false,
};

const raw = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === "string" ? value.slice(0, 4000) : "";
};

/** The values as typed, to show again; never stored. */
export function readLeadValues(form: FormData): LeadValues {
  const interest = raw(form, "interest");
  const consent = form.get("consent");
  return {
    name: raw(form, "name"),
    email: raw(form, "email"),
    phone: raw(form, "phone"),
    company: raw(form, "company"),
    interest: interests.includes(interest as Interest)
      ? (interest as Interest)
      : "",
    message: raw(form, "message"),
    consent: consent === "on" || consent === "true",
  };
}

/** The state the form shows: values only while it is still on screen. */
export function withValues(state: LeadState, form: FormData): ContactFormState {
  return state.status === "sent"
    ? state
    : { ...state, values: readLeadValues(form) };
}
