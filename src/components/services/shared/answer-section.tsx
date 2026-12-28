import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import type { SectionGround } from "./answers-order";

/** On a full colour the text, the lines and the focus ring take its tone. */
const tones: Partial<Record<SectionGround, "dark" | "light">> = {
  teal: "dark",
  amber: "light",
  coral: "light",
};

/** One answer's section on its ground, named by its heading or headings. */
export function AnswerSection({
  id,
  labelledBy,
  ground,
  className,
  children,
}: {
  id?: string;
  /** The ids of the headings, with a space between two. */
  labelledBy: string;
  ground: SectionGround;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-tone={tones[ground]}
      className={cn("web-section", `wa-${ground}`, className)}
    >
      <div className="web-wrap">{children}</div>
    </section>
  );
}
