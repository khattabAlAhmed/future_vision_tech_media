import { PictureFiles } from "../shared/picture-files";
import { partColors } from "./geometry";
import { isClosed, type PartName } from "./machine-state";
import { TwoPictures } from "./parts";
import { platePictures, shutterPictures, stripPictures } from "./pictures";
import { Screen, type ScreenProps } from "./screens";

/** The colour of a part, for its enamel and for its switch. */
export const colorOf = (part: PartName) =>
  part === "alerts" ? "strip" : partColors[part];

/**
 * A bay of the machine (spec 0023.5, AC-C2, AC-C4): a button that adds its
 * part, or the part itself, and the shutter that closes over it.
 */
export function Bay({
  part,
  onChange,
  ...props
}: ScreenProps & {
  part: PartName;
  onChange: (part: PartName, isIn: boolean) => void;
}) {
  const { machine, words } = props;
  const { name } = words.fields[machine.field][part];
  const isIn = machine.parts.includes(part);
  const closed = isClosed(machine, part);
  const color = colorOf(part);
  return (
    <li
      className="cs-bay"
      data-part={part}
      data-full={isIn || undefined}
      data-closed={closed || undefined}
    >
      <button
        type="button"
        className="cs-add"
        aria-label={`${words.add} ${name}`}
        onClick={() => onChange(part, true)}
      >
        <span>{words.add}</span> <b>{name}</b>
      </button>
      {isIn ? (
        <div
          className="cs-part"
          data-color={color}
          inert={closed}
          aria-hidden={closed || undefined}
        >
          <TwoPictures
            className="cs-skin"
            {...(color === "strip" ? stripPictures : platePictures[color])}
          />
          <i className="cs-rim" />
          <div className="cs-bar">
            <h3>{name}</h3>
            <button
              type="button"
              className="cs-off"
              onClick={() => onChange(part, false)}
            >
              <span>{words.remove}</span>
              <span className="sr-only"> {name}</span>
            </button>
          </div>
          <div className="cs-screen" data-screen={part}>
            <div className="cs-in">
              <Screen part={part} {...props} />
            </div>
            <i className="cs-sleep" />
          </div>
          <i className="cs-glow" />
        </div>
      ) : null}
      <div className="cs-shut" aria-hidden={!closed}>
        <div className="cs-blind">
          <i className="cs-slats" />
          {part === "alerts" ? null : (
            <PictureFiles picture={shutterPictures.foot} alt="" />
          )}
          <p>
            <b>{name}</b> {words.hidden}
          </p>
        </div>
      </div>
    </li>
  );
}
