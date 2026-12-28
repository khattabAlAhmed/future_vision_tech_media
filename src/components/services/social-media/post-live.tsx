"use client";

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import type { Locale } from "@/lib/i18n/editions";

import { PictureFiles } from "../shared/picture-files";
import { Choices } from "./choices";
import { Iso } from "./parts";
import { postPictures, sealPicture } from "./pictures";
import { lengths, places, printNames, tones } from "./plan";
import {
  newPost,
  postReducer,
  type PostAction,
  type PostChange,
} from "./post-state";
import type { Print } from "./print-engine";
import { whenNear } from "./screen";
import type { PostWords } from "./words";

/**
 * The print and its controls (AC-H10). The reducer holds what the visitor
 * chose, and `print-engine.ts`, which comes when the section is near, moves
 * the paper, the words and the picture after it.
 */
export function PostLive({
  locale,
  words,
  shop,
  children,
}: {
  locale: Locale;
  words: PostWords;
  shop: string;
  /** The heading, and the texts for a page without code. */
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const print = useRef<Print | null>(null);
  const [post, dispatch] = useReducer(postReducer, newPost);
  const [isNear, setIsNear] = useState(false);
  const { tone, length, picture, place, seal } = post;
  const latest = useRef(post);

  useEffect(
    () =>
      root.current ? whenNear(root.current, () => setIsNear(true)) : undefined,
    [],
  );
  useEffect(() => {
    if (!isNear) return;
    let isGone = false;
    void import("./print-engine").then(({ startPrint }) => {
      if (isGone || !root.current) return;
      print.current = startPrint(root.current, latest.current);
    });
    return () => {
      isGone = true;
      print.current?.stop();
      print.current = null;
    };
  }, [isNear]);
  useLayoutEffect(() => {
    latest.current = post;
    print.current?.show(post);
  }, [post]);

  // Next.js keeps a page it leaves, hidden, with its state.
  useLayoutEffect(() => () => dispatch({ type: "restart" }), []);

  /** The button that was pressed goes, so the next one takes its focus. */
  const act = (action: PostAction) => {
    dispatch(action);
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLElement>(".sm-state button")
        ?.focus({ preventScroll: true }),
    );
  };
  const change = (next: PostChange) =>
    dispatch({ type: "change", change: next });

  return (
    <div ref={root} className="sm-desk">
      <div>
        {children}
        <div className="sm-live">
          <p className="sm-under">{words.hint}</p>
          <Choices
            className="sm-row"
            legend={words.tone}
            names={tones}
            words={words.tones}
            value={tone}
            onChoose={(next) => change({ tone: next })}
          />
          <Choices
            className="sm-row"
            legend={words.length}
            names={lengths}
            words={words.lengths}
            value={length}
            onChoose={(next) => change({ length: next })}
          />
          <Choices
            className="sm-row"
            legend={words.picture}
            names={printNames}
            words={words.pictures}
            value={picture}
            onChoose={(next) => change({ picture: next })}
          />
          <Choices
            className="sm-row"
            legend={words.place}
            names={places}
            words={words.places}
            value={place}
            onChoose={(next) => change({ place: next })}
          />
          <p className="sm-about">
            <Iso text={words.notes[place]} locale={locale} />
          </p>
          <div className="sm-state" role="status">
            {seal === "done" ? (
              <>
                <p>
                  <b>{words.done}</b>
                  <br />
                  <Iso text={words.when} locale={locale} />
                </p>
                <button type="button" onClick={() => act({ type: "undo" })}>
                  {words.undo}
                </button>
              </>
            ) : (
              <>
                <p>{seal === "again" ? words.again : words.wait}</p>
                <button
                  type="button"
                  className={buttonStyles({ size: "lg" })}
                  onClick={() => act({ type: "approve" })}
                >
                  <FacetLayer />
                  {words.approve}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <div
        className="sm-print"
        data-place={place}
        data-sealed={seal === "done" || undefined}
      >
        <div className="sm-cut">
          <div className="sm-paper">
            <div className="sm-on">
              <p className="sm-shop">{shop}</p>
              <div className="sm-pic">
                {/* All three are there, so that one can fade into another. */}
                {printNames.map((name) => (
                  <div
                    key={name}
                    className="sm-shot"
                    data-on={name === picture || undefined}
                  >
                    <PictureFiles picture={postPictures[name]} alt="" />
                  </div>
                ))}
                <i className="sm-dusk" />
                <i className="sm-mat" />
                <i className="sm-mat" />
                <i className="sm-mat" />
              </div>
              <p className="sm-text">
                {words.text[tone][length].split(" ").map((word, i) => (
                  <Fragment key={i}>
                    <span>
                      <Iso text={word} locale={locale} />
                    </span>{" "}
                  </Fragment>
                ))}
              </p>
            </div>
          </div>
        </div>
        <div className="sm-seal">
          <PictureFiles picture={sealPicture} alt="" />
        </div>
      </div>
    </div>
  );
}
