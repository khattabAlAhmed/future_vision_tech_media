"use client";

import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";

import { readLevel } from "@/components/motion/motion-store";
import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { requestLinks, type Ways } from "../shared/request-links";
import {
  emptyRequest,
  longestAnswer,
  messageOf,
  requestReducer,
  sheetOf,
  type RequestAction,
  type RequestLine,
  type Sheet,
} from "./request-state";
import type { PaperWords, RequestWords } from "./words";

/** The same points as a list to read, for a page without code. */
const Plain = ({ items }: { items: readonly RequestLine[] }) => (
  <ul className="sv-plain">
    {items.map(({ key, text }) => (
      <li key={key}>{text}</li>
    ))}
  </ul>
);

/** What the visitor's answers become. `data-part` settles in when it is new. */
function Paper({
  title,
  sheet: { answers, ready },
  words,
  mark,
}: {
  title: string;
  sheet: Sheet;
  words: PaperWords;
  mark: ReactNode;
}) {
  const isEmpty = answers.length + ready.length === 0;
  return (
    <div className="sv-sheet sv-live">
      <i className="sv-stock" />
      <div className="sv-ink">
        {mark}
        <h3>{words.title}</h3>
        <div className="sv-lines">
          <dl>
            <div data-part="">
              <dt>{words.service}:</dt> <dd>{title}</dd>
            </div>
            {answers.map(({ key, name, text }) => (
              <div key={key} data-part="">
                <dt>{name}:</dt>{" "}
                <dd>
                  <bdi>{text}</bdi>
                </dd>
              </div>
            ))}
            {ready.length > 0 ? (
              <div className="sv-have">
                <dt data-part="">{words.ready}:</dt>
                <dd>
                  <ul>
                    {ready.map(({ key, text }) => (
                      <li key={key} data-part="">
                        {text}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ) : null}
          </dl>
          {isEmpty ? <p className="sv-blank">{words.blank}</p> : null}
        </div>
      </div>
    </div>
  );
}

/** Where everything on the tray stands, before an answer changes it. */
interface Places {
  tops: Map<HTMLElement, number>;
  height: number;
}

const partsOf = (tray: HTMLElement) =>
  tray.querySelectorAll<HTMLElement>("[data-part]");

/** The sheet grows and its lines move over, then the new one settles in. */
function settle(tray: HTMLElement, { tops, height }: Places) {
  const level = readLevel();
  if (level === "still") return;
  const isFull = level === "full";
  const how: KeyframeAnimationOptions = {
    duration: isFull ? 320 : 140,
    easing: "cubic-bezier(.2, .8, .2, 1)",
  };
  const paper = tray.querySelector<HTMLElement>(".sv-sheet");
  const now = paper?.offsetHeight ?? height;
  if (isFull && now !== height)
    paper
      ?.querySelector(".sv-stock")
      ?.animate(
        [{ transform: `scaleY(${height / now})` }, { transform: "none" }],
        how,
      );
  for (const part of partsOf(tray)) {
    const top = tops.get(part);
    if (top === undefined)
      part.animate(
        [
          { opacity: 0, transform: isFull ? "translateY(-12px)" : "none" },
          { opacity: 1, transform: "none" },
        ],
        how,
      );
    else if (isFull && top !== part.offsetTop)
      part.animate(
        [
          { transform: `translateY(${top - part.offsetTop}px)` },
          { transform: "none" },
        ],
        how,
      );
  }
}

/**
 * What is in the window stays there: the tray stands under the header beside
 * the questions, and one taller than the window shows its end.
 */
const stick = (tray: HTMLElement) =>
  tray.style.setProperty(
    "--stick",
    `${Math.min(96, innerHeight - tray.offsetHeight - 14)}px`,
  );

/** The questions and the sheet (AC-I12). Nothing is stored and nothing sent. */
export function RequestLive({
  title,
  factors,
  needs,
  ways,
  words,
  newTab,
  mark,
}: {
  title: string;
  factors: readonly RequestLine[];
  needs: readonly RequestLine[];
  ways: Ways;
  words: RequestWords;
  /** What a screen reader hears after a link that opens a new tab. */
  newTab: string;
  mark: ReactNode;
}) {
  const [state, dispatch] = useReducer(requestReducer, emptyRequest);
  const fields = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const places = useRef<Places | null>(null);

  const sheet = sheetOf(state, factors, needs);
  const links = requestLinks(
    ways,
    `${words.paper.title}: ${title}`,
    messageOf(title, sheet, words.paper),
  );

  function change(action: RequestAction) {
    const box = tray.current;
    if (box) {
      places.current = {
        tops: new Map([...partsOf(box)].map((part) => [part, part.offsetTop])),
        height: box.querySelector<HTMLElement>(".sv-sheet")?.offsetHeight ?? 0,
      };
    }
    dispatch(action);
  }

  useLayoutEffect(() => {
    const box = tray.current;
    if (!box) return;
    const ink = box.querySelector<HTMLElement>(".sv-ink");
    // Paper that grew does not shrink again under the hand that writes.
    if (ink && places.current) {
      const height = Math.max(
        ink.offsetHeight,
        parseFloat(ink.style.minHeight) || 0,
      );
      ink.style.minHeight = `${height}px`;
    }
    stick(box);
    if (places.current) settle(box, places.current);
    places.current = null;
  }, [state]);

  // What was written or ticked before this code arrived counts too.
  useEffect(() => {
    for (const input of fields.current?.querySelectorAll("input") ?? []) {
      const { name: key, value: text, checked: isReady } = input;
      if (input.type === "checkbox") {
        if (isReady) dispatch({ type: "tick", key, isReady });
      } else if (text) dispatch({ type: "write", key, text });
    }
  }, []);

  useEffect(() => {
    const onResize = () => {
      const box = tray.current;
      if (!box) return;
      const ink = box.querySelector<HTMLElement>(".sv-ink");
      if (ink) ink.style.minHeight = "";
      stick(box);
    };
    addEventListener("resize", onResize);
    // The site's typefaces change the height of the sheet when they arrive.
    void document.fonts?.ready.then(onResize);
    return () => removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="sv-desk">
      <div ref={fields} className="sv-fields">
        {factors.length > 0 ? (
          <div>
            <h3>{words.cost}</h3>
            <div className="sv-live">
              {factors.map(({ key, text }) => {
                const written = state.written[key] ?? "";
                return (
                  <label key={key} className="sv-line">
                    <span>{text}</span>
                    <input
                      type="text"
                      name={key}
                      value={written}
                      // An empty line keeps the page's own direction.
                      dir={written ? "auto" : undefined}
                      maxLength={longestAnswer}
                      autoComplete="off"
                      onChange={(event) =>
                        change({
                          type: "write",
                          key,
                          text: event.currentTarget.value,
                        })
                      }
                    />
                  </label>
                );
              })}
            </div>
            <Plain items={factors} />
          </div>
        ) : null}
        {needs.length > 0 ? (
          <fieldset>
            <legend>
              <h3>{words.needs}</h3>
            </legend>
            <p className="sv-live">{words.tick}</p>
            <div className="sv-live">
              {needs.map(({ key, text }) => (
                <label key={key} className="sv-tick">
                  <input
                    type="checkbox"
                    name={key}
                    checked={state.ready[key] ?? false}
                    autoComplete="off"
                    onChange={(event) =>
                      change({
                        type: "tick",
                        key,
                        isReady: event.currentTarget.checked,
                      })
                    }
                  />
                  <i />
                  <span>{text}</span>
                </label>
              ))}
            </div>
            <Plain items={needs} />
          </fieldset>
        ) : null}
      </div>
      <div ref={tray} className="sv-tray">
        <Paper title={title} sheet={sheet} words={words.paper} mark={mark} />
        <div className="sv-send" data-part="">
          <div className="wa-ways">
            {links.map(({ way, href }, i) => (
              <a
                key={way}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({
                  size: "lg",
                  className: i === 0 ? "wa-way wa-way-first" : "wa-way",
                })}
              >
                <FacetLayer />
                {words[way]} <VisuallyHidden>{newTab}</VisuallyHidden>
              </a>
            ))}
          </div>
          <p>{words.note}</p>
        </div>
      </div>
    </div>
  );
}
