import type { FAQPage } from "schema-dts";

export interface FaqItem {
  question: string;
  /** Plain text: the caller converts Portable Text with `toPlainText`. */
  answer: string;
}

/** The questions on a page (spec 0006, AC-9). */
export function faqPageNode(items: readonly FaqItem[]): FAQPage {
  return {
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
