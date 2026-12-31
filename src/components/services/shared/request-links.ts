import { mailtoHref, whatsappHref } from "@/lib/contact";

// The addresses of a request the visitor writes on the page (spec 0023.5 and
// 0023.9). Pure. Nothing here sends anything: the visitor's own app opens with
// the message in it.

/** Site settings may hold both ways, one or none. */
export interface Ways {
  whatsapp: string | null;
  email: string | null;
}

/** The addresses that open the visitor's app with the message in it. */
export function requestLinks(
  { whatsapp, email }: Ways,
  title: string,
  message: string,
): { way: keyof Ways; href: string }[] {
  // Mail wants both signs at the end of a line (RFC 6068).
  const body = encodeURIComponent(message.replaceAll("\n", "\r\n"));
  return [
    ...(whatsapp
      ? [{ way: "whatsapp" as const, href: whatsappHref(whatsapp, message) }]
      : []),
    ...(email
      ? [
          {
            way: "email" as const,
            href: `${mailtoHref(email, title)}&body=${body}`,
          },
        ]
      : []),
  ];
}
