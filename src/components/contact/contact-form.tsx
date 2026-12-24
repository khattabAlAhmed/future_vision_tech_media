"use client";

import { CheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";

import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import { useUiText } from "@/components/ui/ui-provider";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Edition } from "@/lib/i18n/editions";
import {
  emptyLeadValues,
  withValues,
  type ContactFormState,
  type LeadValues,
} from "@/lib/leads/form-state";
import { interests, type LeadError, type LeadField } from "@/lib/leads/parse";
import { nextSend, type Send } from "@/lib/leads/send-id";
import { submitLead } from "@/lib/leads/submit";

import { NativeField } from "./native-field";

type Text = Dictionary["ui"]["contact"];

export interface ContactFormProps {
  edition: Edition;
  text: Text;
  /** Where to go instead when sending fails; each only when set. */
  channels: { whatsapp: string | null; email: string | null };
  /** A fresh page of the form, for "send another request". */
  resetHref: string;
  /**
   * The state art (spec 0020.4, AC-Y3), rendered on the server and handed
   * in, so the drawings add nothing to this island's code.
   */
  art: { sending: ReactNode; sent: ReactNode; failed: ReactNode };
}

const initial: ContactFormState = { status: "idle" };

// textLinkStyles' look; text-link.tsx is a server module.
const linkClass =
  "wrap-break-word text-link underline decoration-1 underline-offset-[0.2em] transition-[text-decoration-thickness] duration-150 hover:decoration-2";

/** The dictionary words for a field's error code. */
function errorText(
  text: Text["errors"],
  field: LeadField,
  code: LeadError | undefined,
): string | undefined {
  if (!code) return undefined;
  switch (field) {
    case "name":
    case "message":
      return code === "tooShort" || code === "tooLong"
        ? text[field][code]
        : text[field].required;
    case "contact":
      return text.contact;
    case "email":
      return text.email;
    case "phone":
      return text.phone;
    case "company":
      return text.company;
    case "interest":
      return text.interest;
    case "consent":
      return text.consent;
  }
}

/**
 * One send from the browser. The call rejects when no answer comes back (the
 * network dropped, the server is down or was just replaced), and an error
 * thrown here would swap the whole page for the error page and lose what the
 * visitor typed. So it becomes the form's own "failed" state instead. The
 * error is dropped, never logged: it says nothing we act on.
 */
async function sendLead(form: FormData): Promise<ContactFormState> {
  try {
    return await submitLead(initial, form);
  } catch {
    return withValues({ status: "failed", reason: "unavailable" }, form);
  }
}

/**
 * The contact form (spec 0016). The server action is the form's `action`
 * through `useActionState`, so it sends without JavaScript; with it, the
 * submit handler calls the same action through `sendLead`. The server
 * re-checks every field. Native radios and checkbox keep it usable before
 * hydration.
 */
export function ContactForm({
  edition,
  text,
  channels,
  resetHref,
  art,
}: ContactFormProps) {
  // The answer to a send without JavaScript, already in the server HTML.
  const [posted, formAction] = useActionState(submitLead, initial);
  // The answer to the last send from here, which then wins.
  const [answer, setAnswer] = useState<ContactFormState | null>(null);
  const [pending, startTransition] = useTransition();
  const state = answer ?? posted;
  const { required } = useUiText();
  const formRef = useRef<HTMLFormElement>(null);
  // The last send, so sending the same text again is known as a repeat
  // (AC-8). In memory only; a fresh page of the form starts a new request.
  const sendRef = useRef<Send | null>(null);
  const startedRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const failedRef = useRef<HTMLDivElement>(null);
  const summaryId = useId();
  const consentErrorId = useId();
  const interestErrorId = useId();

  // Uncontrolled fields: what the visitor typed stays in the page (the form
  // is never reset), even when typed before hydration. Without JavaScript
  // the server sends the values back as the defaults.
  const values: LeadValues = state.values ?? emptyLeadValues;
  // A field's error clears once the visitor edits it, until the next send.
  const [edited, setEdited] = useState<{
    state: ContactFormState;
    fields: LeadField[];
  }>({ state, fields: [] });
  const fieldsEdited = edited.state === state ? edited.fields : [];

  const errors = state.status === "invalid" ? state.errors : {};
  const error = (field: LeadField) =>
    fieldsEdited.includes(field)
      ? undefined
      : errorText(text.errors, field, errors[field]);

  const touch = (...fields: LeadField[]) => {
    setEdited((current) => ({
      state,
      fields: [...(current.state === state ? current.fields : []), ...fields],
    }));
  };

  // After a send: the confirmation takes focus, or the first invalid field.
  // A failure is announced as an alert; it sits above the fields, so bring it
  // into view for a visitor who is down at the button.
  useEffect(() => {
    if (state.status === "sent") sentRef.current?.focus();
    if (state.status === "failed") {
      failedRef.current?.scrollIntoView({ block: "nearest" });
    }
    if (state.status === "invalid") {
      formRef.current
        ?.querySelector<HTMLElement>(
          '[aria-invalid="true"], [data-invalid] input',
        )
        ?.focus();
    }
  }, [state]);

  // The fill time starts at the first focus in the form (AC-4).
  const stamp = () => {
    if (startedRef.current && !startedRef.current.value) {
      startedRef.current.value = String(Date.now());
    }
  };

  if (state.status === "sent") {
    return (
      <div className="flex flex-col gap-6 border border-line bg-surface-raised p-8 [--art-lead:var(--surface-raised)] md:p-10">
        {art.sent}
        <h3
          ref={sentRef}
          tabIndex={-1}
          className="font-display text-heading-2 text-ink focus:outline-none"
        >
          {text.sent.title}
        </h3>
        <p className="text-body-lg text-ink-muted">{text.sent.text}</p>
        {state.reference ? (
          <p className="flex flex-wrap items-baseline gap-3 text-body text-ink">
            <span>{text.sent.reference}</span>
            <bdi
              dir="ltr"
              className="font-mono text-heading-3 tracking-widest text-highlight"
            >
              {state.reference}
            </bdi>
          </p>
        ) : null}
        <a href={resetHref} className={cn(linkClass, "text-small")}>
          {text.sent.again}
        </a>
      </div>
    );
  }

  const onInvalidInterest = Boolean(error("interest"));
  const consentError = error("consent");

  return (
    <form
      ref={formRef}
      action={formAction}
      onFocus={stamp}
      aria-describedby={state.status === "invalid" ? summaryId : undefined}
      noValidate
      className="flex flex-col gap-8"
      // With JavaScript the action is sent from here, so React does not
      // reset the form: React Aria's fields answer a reset by clearing their
      // values, and the visitor would lose what they typed (AC-2). Without
      // JavaScript the form posts to the action on its own.
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        // `randomUUID` exists only on https and localhost; without it the
        // request goes out with no id, as it does without JavaScript.
        if (typeof crypto.randomUUID === "function") {
          sendRef.current = nextSend(sendRef.current, data, () =>
            crypto.randomUUID(),
          );
          data.set("sendId", sendRef.current.id);
        }
        startTransition(async () => {
          const next = await sendLead(data);
          startTransition(() => setAnswer(next));
        });
      }}
    >
      <input type="hidden" name="edition" value={edition} />
      {/* No value from React: hydration must not clear a stamp already set. */}
      <input ref={startedRef} type="hidden" name="startedAt" />
      {/* The honeypot: off screen, out of the tab order, hidden from assistive tech. */}
      <div
        aria-hidden="true"
        className="absolute -z-10 size-px overflow-hidden opacity-0"
      >
        <label>
          {text.honeypot}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </label>
      </div>

      <p className="text-small text-ink-muted">{text.formIntro}</p>

      <div role="status" aria-live="polite" className="empty:hidden">
        {state.status === "invalid" ? (
          <p
            id={summaryId}
            className="flex items-start gap-3 border border-danger p-4 text-body text-ink"
          >
            <WarningCircleIcon
              size={20}
              aria-hidden="true"
              className="mt-[0.2em] shrink-0 text-danger"
            />
            {text.errors.summary}
          </p>
        ) : null}
      </div>

      {state.status === "failed" ? (
        <div
          ref={failedRef}
          role="alert"
          className="flex scroll-mt-6 flex-col gap-4 border border-danger p-5 text-body text-ink"
        >
          <div className="flex items-center gap-5">
            {art.failed}
            <p>{text.failed[state.reason]}</p>
          </div>
          <p className="flex flex-wrap gap-x-6 gap-y-2 ps-19">
            {channels.whatsapp ? (
              <a href={channels.whatsapp} className={linkClass}>
                {text.whatsapp}
              </a>
            ) : null}
            {channels.email ? (
              <a href={channels.email} className={linkClass}>
                {text.email}
              </a>
            ) : null}
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <NativeField
          requiredLabel={required}
          label={text.fields.name}
          name="name"
          autoComplete="name"
          isRequired
          defaultValue={values.name}
          onChange={() => touch("name")}
          errorMessage={error("name")}
        />
        <NativeField
          requiredLabel={required}
          label={`${text.fields.company} (${text.fields.optional})`}
          name="company"
          autoComplete="organization"
          defaultValue={values.company}
          onChange={() => touch("company")}
          errorMessage={error("company")}
        />
        <NativeField
          requiredLabel={required}
          label={text.fields.email}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          description={text.fields.contactHint}
          defaultValue={values.email}
          onChange={() => touch("email", "contact")}
          errorMessage={error("email") ?? error("contact")}
        />
        <NativeField
          requiredLabel={required}
          label={text.fields.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          description={text.fields.phoneHint}
          defaultValue={values.phone}
          onChange={() => touch("phone", "contact")}
          errorMessage={error("phone")}
        />
      </div>

      <fieldset
        className="flex flex-col gap-3"
        aria-describedby={onInvalidInterest ? interestErrorId : undefined}
        data-invalid={onInvalidInterest || undefined}
      >
        <legend className="mb-3 text-small font-semibold text-ink">
          {text.fields.interest}
          <span aria-hidden="true" className="ms-1 text-danger">
            *
          </span>
          <span className="sr-only"> ({required})</span>
        </legend>
        <div className="flex flex-wrap gap-3">
          {interests.map((interest) => (
            <label
              key={interest}
              className={cn(
                "relative flex min-h-12 cursor-pointer items-center gap-3 border px-5 text-body text-ink transition-colors duration-150",
                "border-line hover:border-ink",
                "has-checked:border-ink has-checked:bg-ink has-checked:text-surface",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-focus-visible:outline-solid",
                onInvalidInterest && "border-danger",
              )}
            >
              <input
                type="radio"
                name="interest"
                value={interest}
                required
                defaultChecked={values.interest === interest}
                onChange={() => touch("interest")}
                className="peer sr-only"
              />
              {text.interests[interest]}
            </label>
          ))}
        </div>
        {onInvalidInterest ? (
          <p
            id={interestErrorId}
            className="flex items-start gap-2 text-small text-danger"
          >
            <WarningCircleIcon
              size={16}
              aria-hidden="true"
              className="mt-[0.2em] shrink-0"
            />
            {error("interest")}
          </p>
        ) : null}
      </fieldset>

      <NativeField
        requiredLabel={required}
        label={text.fields.message}
        name="message"
        multiline
        isRequired
        description={text.fields.messageHint}
        defaultValue={values.message}
        onChange={() => touch("message")}
        errorMessage={error("message")}
      />

      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-start gap-3 py-1 text-body text-ink">
          <span className="relative mt-0.5 flex size-6 shrink-0">
            <input
              type="checkbox"
              name="consent"
              required
              aria-invalid={Boolean(consentError) || undefined}
              aria-describedby={consentError ? consentErrorId : undefined}
              defaultChecked={values.consent}
              onChange={() => touch("consent")}
              className={cn(
                "peer size-6 cursor-pointer appearance-none border bg-surface transition-colors duration-150",
                "border-line checked:border-ink checked:bg-ink hover:border-ink",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus focus-visible:outline-solid",
                consentError && "border-danger",
              )}
            />
            <CheckIcon
              size={16}
              weight="bold"
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 hidden text-surface peer-checked:block"
            />
          </span>
          <span>
            {text.fields.consent}
            <span aria-hidden="true" className="ms-1 text-danger">
              *
            </span>
            <span className="sr-only"> ({required})</span>
          </span>
        </label>
        {consentError ? (
          <p
            id={consentErrorId}
            className="flex items-start gap-2 ps-9 text-small text-danger"
          >
            <WarningCircleIcon
              size={16}
              aria-hidden="true"
              className="mt-[0.2em] shrink-0"
            />
            {consentError}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          aria-disabled={pending || undefined}
          className={buttonStyles({ size: "lg" })}
        >
          <FacetLayer />
          {pending ? text.sending : text.submit}
        </button>
        {pending ? art.sending : null}
      </div>
    </form>
  );
}
