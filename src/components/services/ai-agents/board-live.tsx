"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { PictureFiles } from "../shared/picture-files";
import { startBoard, type BoardEngine } from "./board-engine";
import {
  channelNames,
  firstJoin,
  isChannel,
  isSystem,
  systemNames,
  type Join,
} from "./board-names";
import { endNames, type EndName } from "./cord";
import { Mixed, RoomFor } from "./parts";
import { boardPictures } from "./pictures";
import type { BoardWords } from "./words";

/** What the assistant can do between a channel and a system. */
const pairText = ({ channel, system }: Join, words: BoardWords) =>
  `${words.channels[channel].when} ${words.systems[system].then}`;

/** The first half where it stands alone: open, as the second half begins. */
const openHalf = (when: string) => when.replace(/[,،]$/, "…");

/**
 * Two sides of sockets and one cord (AC-A8). A name, the arrow keys and a plug
 * pulled by hand all choose the same. `board-engine.ts` moves the cord.
 */
export function BoardLive({ words }: { words: BoardWords }) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<BoardEngine | null>(null);
  const [join, setJoin] = useState<Join>(firstJoin);
  const { channels, systems } = words;

  /** The same join with another name at one end. */
  const joined = (was: Join, name: string): Join => ({
    channel: isChannel(name) ? name : was.channel,
    system: isSystem(name) ? name : was.system,
  });

  useLayoutEffect(() => {
    if (!root.current) return;
    const own = startBoard(root.current, firstJoin, (name) =>
      setJoin((was) => joined(was, name)),
    );
    engine.current = own;
    return () => {
      own?.stop();
      engine.current = null;
      // A page that is left and opened again starts as new.
      setJoin(firstJoin);
    };
  }, []);

  function choose(end: EndName, name: string) {
    const next = joined(join, name);
    flushSync(() => setJoin(next));
    engine.current?.plugInto(next, end);
  }

  const { jack, plug } = boardPictures;
  const portOf = (
    end: EndName,
    name: string,
    title: string,
    more: string[],
  ) => (
    <label key={name} className="aa-port">
      <input
        type="radio"
        name={`aa-${end}`}
        value={name}
        checked={join[end] === name}
        onChange={() => choose(end, name)}
      />
      <span className="aa-name">{title}</span>
      <span className="aa-jack" data-jack={end} data-name={name}>
        <PictureFiles picture={jack} alt="" />
        <span className="aa-lit">
          <PictureFiles picture={jack.lit} alt="" />
        </span>
      </span>
      {/* For a page without code, where the cord joins nothing. */}
      <span className="aa-more">
        {more.map((text) => (
          <span key={text}>
            <Mixed text={text} />
          </span>
        ))}
      </span>
    </label>
  );
  const pair = pairText(join, words);
  const isChanged = join !== firstJoin;
  const { note } = channels[join.channel];

  return (
    <>
      <div ref={root} className="aa-board">
        <fieldset className="aa-side" data-side="channel">
          <legend>{words.sides.channel}</legend>
          {channelNames.map((name) => {
            const { name: title, when, note: about } = channels[name];
            return portOf("channel", name, title, [openHalf(when), about]);
          })}
        </fieldset>
        <fieldset className="aa-side" data-side="system">
          <legend>{words.sides.system}</legend>
          {systemNames.map((name) =>
            portOf("system", name, systems[name].name, [
              `…${systems[name].then}`,
            ]),
          )}
        </fieldset>
        <canvas className="aa-cord" aria-hidden="true" />
        <div className="aa-plugs" aria-hidden="true">
          {endNames.map((end) => (
            <div
              key={end}
              className="aa-plug"
              data-end={end}
              onPointerDown={({ nativeEvent }) =>
                engine.current?.grab(nativeEvent, end)
              }
            >
              <PictureFiles picture={plug} alt="" />
            </div>
          ))}
        </div>
      </div>
      <div className="aa-both">
        <div className="aa-room">
          <p role="status" aria-live="polite">
            <span key={pair} data-new={isChanged || undefined}>
              {pair}
            </span>
          </p>
          <RoomFor
            texts={channelNames.flatMap((channel) =>
              systemNames.map((system) => pairText({ channel, system }, words)),
            )}
          />
        </div>
        <div className="aa-room">
          <p key={note} data-new={isChanged || undefined}>
            <Mixed text={note} />
          </p>
          <RoomFor texts={channelNames.map((name) => channels[name].note)} />
        </div>
      </div>
    </>
  );
}
