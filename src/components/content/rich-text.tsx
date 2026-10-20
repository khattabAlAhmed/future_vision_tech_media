import {
  PortableText,
  toPlainText,
  type PortableTextBlock,
  type PortableTextComponents,
} from "next-sanity";

import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { TextLink } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";

/** A `blockContent` value, as `servicePageQuery` and later pages project it. */
export type RichTextValue = readonly { _type: string; _key?: string }[];

function warnMissing(message: string) {
  if (process.env.NODE_ENV === "development")
    console.warn(`RichText: ${message}`);
}

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <Text>{children}</Text>,
    h2: ({ children }) => <Heading level={2}>{children}</Heading>,
    h3: ({ children }) => <Heading level={3}>{children}</Heading>,
  },
  list: {
    bullet: ({ children }) => (
      <ul className="flex list-disc flex-col gap-2 ps-6 text-body">
        {children}
      </ul>
    ),
    number: ({ children }) => (
      <ol className="flex list-decimal flex-col gap-2 ps-6 text-body">
        {children}
      </ol>
    ),
  },
  listItem: ({ children }) => <li className="ps-1">{children}</li>,
  marks: {
    strong: ({ children }) => (
      <strong className="font-semibold">{children}</strong>
    ),
    em: ({ children }) => <em>{children}</em>,
    link: ({ value, children }) => {
      const href = typeof value?.href === "string" ? value.href : "";
      // The schema allows http, https, mailto and tel only (blockContent).
      return (
        <TextLink href={href} external={/^https?:/i.test(href)}>
          {children}
        </TextLink>
      );
    },
  },
  // Anything the renderer does not know shows its plain text, never a gap.
  unknownBlockStyle: ({ children }) => <Text>{children}</Text>,
  unknownMark: ({ children }) => <>{children}</>,
  unknownType: ({ value }) => {
    const text = toPlainText([value as PortableTextBlock]);
    return text ? <Text>{text}</Text> : null;
  },
};

/**
 * The one Portable Text renderer (spec 0008, AC-6), a server component.
 * Blocks map to `Text` and `Heading`, links to `TextLink`. Renders nothing
 * for an empty value.
 */
export function RichText({
  value,
  className,
}: {
  value: RichTextValue | null | undefined;
  className?: string;
}) {
  if (!value || value.length === 0) return null;
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <PortableText
        value={value as PortableTextBlock[]}
        components={components}
        onMissingComponent={(message) => warnMissing(message)}
      />
    </div>
  );
}
