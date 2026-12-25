import { Bolts } from "./bolts";
import { PlateLive } from "./gate";
import { technologies } from "./technologies";
import type { PlateWords } from "./words";

/** The maker's plate: what this site is really built with (AC-W12). */
export function Plate({ words }: { words: PlateWords }) {
  return (
    <PlateLive>
      <div className="ww-plate-head">
        <h3 className="web-h2-small">{words.title}</h3>
        <p>{words.text}</p>
      </div>
      <dl>
        {technologies.map((name) => (
          <div key={name}>
            <dt dir="ltr">{name}</dt>
            <dd>{words.uses[name]}</dd>
          </div>
        ))}
      </dl>
      <Bolts />
    </PlateLive>
  );
}
