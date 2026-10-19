import type { Graph, Thing } from "schema-dts";

/** JSON with every `<` escaped, so CMS text can never close the script tag. */
export function serializeJsonLd(data: Graph | Thing): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// The only way structured data reaches a page (spec 0006, AC-10). A server
// component: it adds no client JavaScript.
export function JsonLd({ data }: { data: Graph | Thing }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
