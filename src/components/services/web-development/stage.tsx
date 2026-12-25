import type { ServicePageProps } from "../types";
import type { StageWords } from "./words";

/** The page's first screen, whole and apart (AC-W1 to AC-W4). */
export function Stage({ service }: ServicePageProps & { words: StageWords }) {
  return (
    <section aria-labelledby="service-title" className="web-section">
      <div className="web-wrap">
        <h1 id="service-title" className="web-h2">
          {service.title}
        </h1>
        <p>{service.summary}</p>
      </div>
    </section>
  );
}
