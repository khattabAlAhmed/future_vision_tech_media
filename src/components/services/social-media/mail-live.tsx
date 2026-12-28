"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { Locale } from "@/lib/i18n/editions";

import type { MailRoom } from "./mail-engine";
import { Iso, percent, ViewPicture, withVars } from "./parts";
import {
  boxNames,
  boxPictures,
  type BoxName,
  type LetterBoxes,
} from "./pictures";
import { messageBoxes } from "./plan";
import { phoneScreen, whenNear } from "./screen";

const { wide, phone } = boxPictures;

/** Where a box, its slot and the flap over it stand in the picture. */
const placeOf = ({ boxes }: LetterBoxes, name: BoxName, view: "" | "p") => {
  const { box, slot } = boxes[name];
  const foot = box[1] + box[3];
  return {
    [`--sm-${view}l`]: percent(box[0]),
    [`--sm-${view}w`]: percent(box[2]),
    [`--sm-${view}b`]: percent(foot),
    [`--sm-${view}fl`]: percent((slot[0] - box[0]) / box[2]),
    [`--sm-${view}ft`]: percent(slot[1] / foot),
    [`--sm-${view}fw`]: percent(slot[2] / box[2]),
    [`--sm-${view}fh`]: percent(slot[3] / foot),
    // The flap is the piece of the picture over the slot, so it can swing.
    [`--sm-${view}fz`]: `${percent(1 / slot[2])} ${percent(1 / slot[3])}`,
    [`--sm-${view}fp`]: `${percent(slot[0] / (1 - slot[2]))} ${percent(slot[1] / (1 - slot[3]))}`,
  };
};
const boxPlaces = boxNames.map((name) =>
  withVars({ ...placeOf(wide, name, ""), ...placeOf(phone, name, "p") }),
);

/** The answer and the reason, as the table in the page's HTML has them. */
const saidOf = (message: number) =>
  [...document.querySelectorAll(`#sm-message-${message} td`)]
    .slice(1)
    .map((cell) => cell.textContent ?? "");

/** Six slips of paper and three letter boxes (AC-H11). */
export function MailLive({
  locale,
  messages,
  boxes,
  labels,
  children,
}: {
  locale: Locale;
  messages: readonly string[];
  boxes: Readonly<Record<BoxName, string>>;
  labels: { answer: string; why: string };
  /** The same in words. */
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const room = useRef<MailRoom | null>(null);
  /** In their boxes, or on the way. */
  const [sent, setSent] = useState<readonly number[]>([]);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let isGone = false;
    const callOff = whenNear(element, () => {
      void import("./mail-engine").then(({ openMail }) => {
        if (isGone) return;
        room.current = openMail(element, {
          onSend: (message) => setSent((all) => [...all, message]),
          onArrive: setNow,
        });
      });
    });
    return () => {
      isGone = true;
      callOff();
      room.current?.stop();
      room.current = null;
    };
  }, []);
  // Next.js keeps a page it leaves, hidden, with its state.
  useLayoutEffect(
    () => () => {
      setSent([]);
      setNow(null);
    },
    [],
  );

  function press(message: number) {
    if (room.current && !sent.includes(message)) {
      room.current.send(message);
      return;
    }
    setSent((all) => [...all, message]);
    setNow(message);
  }

  const box = now === null ? null : messageBoxes[now];
  const [answer, why] = now === null ? [] : saidOf(now);
  return (
    <>
      <div ref={root} className="sm-room sm-live">
        <ul className="sm-slips">
          {messages.map((text, i) => (
            <li key={text}>
              <button
                type="button"
                className="sm-slip"
                data-gone={sent.includes(i) || undefined}
                data-now={i === now || undefined}
                onClick={() => press(i)}
              >
                <Iso text={text} locale={locale} />
              </button>
            </li>
          ))}
        </ul>
        <div className="sm-hall">
          <div className="sm-told" role="status">
            {now === null ? null : (
              <div key={now}>
                {answer ? (
                  <>
                    <h3>{labels.answer}</h3>
                    <p className="sm-says">
                      <Iso text={answer} locale={locale} />
                    </p>
                  </>
                ) : null}
                <h3>{labels.why}</h3>
                <p className={answer ? undefined : "sm-says"}>
                  <Iso text={why ?? ""} locale={locale} />
                </p>
              </div>
            )}
          </div>
          <div className="sm-wall">
            <ViewPicture picture={boxPictures} />
            {boxNames.map((name) => (
              <picture
                key={name}
                className="sm-lit"
                data-on={name === box || undefined}
              >
                <source media={phoneScreen} srcSet={phone.lit[name].src} />
                <img src={wide.lit[name].src} alt="" loading="lazy" />
              </picture>
            ))}
            {boxNames.map((name, i) => (
              <div
                key={name}
                className="sm-letter"
                data-box={name}
                data-on={name === box || undefined}
                style={boxPlaces[i]}
              >
                <i className="sm-flap">
                  <i />
                </i>
                <p>{boxes[name]}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      {children}
    </>
  );
}
