import { Bolts } from "./bolts";
import { AssistantLive } from "./gate";
import type { Sample } from "./sample";
import { LeafPicture, RoasteryMark } from "./sample-site";
import type { AssistantWords } from "./words";

/** The teal band: how an assistant reads the sample site (AC-W9 to AC-W11). */
export function Assistant({
  words: { title, text, note, does, ...talk },
  sample: { site, questions },
}: {
  words: AssistantWords;
  sample: Sample;
}) {
  return (
    <div className="ww-band" data-tone="dark">
      <div className="web-wrap">
        <div className="web-head">
          <h3 className="web-h2">{title}</h3>
          <p>{text}</p>
        </div>
        <AssistantLive
          dir={site.dir}
          words={talk}
          questions={questions}
          facts={site.facts}
          sign={
            <>
              <div className="ww-leaf-head">
                <RoasteryMark />
                <b className="ww-name">{site.name}</b>
              </div>
              <LeafPicture />
              <Bolts />
            </>
          }
        />
        <p className="ww-note">{note}</p>
        <h4 className="ww-does-title">{does.title}</h4>
        <ul className="ww-does">
          {does.list.map((item) => (
            <li key={item.title}>
              <h5 className="web-h3">{item.title}</h5>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
