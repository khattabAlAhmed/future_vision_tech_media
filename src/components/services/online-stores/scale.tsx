import type { ServiceComparison } from "@/components/worlds/service-parts";
import type { Direction } from "@/lib/i18n/editions";

import { CompareTable } from "../shared/compare";
import { PictureFiles } from "../shared/picture-files";
import { ScaleLive } from "./gate";
import { scalePictures } from "./pictures";
import type { ScaleWords } from "./words";

/**
 * A ready made platform or a custom store (AC-S8): the balance, and under it
 * the comparison from the dashboard. Without one, the balance stands alone.
 */
export function Scale({
  comparison,
  dir,
  words,
}: {
  comparison: ServiceComparison | null;
  dir: Direction;
  words: ScaleWords;
}) {
  const { sides, reasons, say, empty } = words;
  const { post, beam, pan } = scalePictures;
  return (
    <section aria-labelledby="os-scale">
      <div data-tone="dark" className="os-scale wa-teal">
        <div className="web-wrap">
          <div className="web-head">
            <h2 id="os-scale" className="web-h2">
              {words.title}
            </h2>
            <p>{words.text}</p>
          </div>
          <ScaleLive
            dir={dir}
            words={{ sides, reasons, say, empty }}
            post={<PictureFiles picture={post} alt="" />}
            beam={<PictureFiles picture={beam} alt="" />}
            pan={<PictureFiles picture={pan} alt="" />}
          />
        </div>
      </div>
      {comparison?.rows.length ? (
        <div className="web-section wa-base">
          <div className="web-wrap">
            <CompareTable comparison={comparison} labelledBy="os-scale" />
          </div>
        </div>
      ) : null}
    </section>
  );
}
