"use client";

import { memo, useId, useLayoutEffect, useRef, useState } from "react";

import type { Locale } from "@/lib/i18n/editions";

import { FileDrawing } from "./file-drawings";
import { useGlass } from "./glass-provider";
import { identityVars, Mixed } from "./parts";
import { people, type Person } from "./people";
import { fadeIn, useFade } from "./use-fade";
import type { FilesWords } from "./words";

const labelNames = ["file", "use", "know"] as const;
const [firstPerson] = people;

/** A new colour changes only CSS, so the drawing itself can stay. */
const Drawing = memo(FileDrawing);

/** The visitor says who asks, and sees the file and what it is for. */
export function FilesLive({
  words,
  locale,
}: {
  words: FilesWords;
  locale: Locale;
}) {
  const id = useId();
  const [{ identity }] = useGlass();
  const [person, setPerson] = useState<Person>(firstPerson);
  const sheet = useRef<HTMLDivElement>(null);
  useFade(sheet, `${person}-${identity.shape}`, fadeIn, 240);
  // Next.js keeps a page it leaves, hidden, with its state.
  useLayoutEffect(() => () => setPerson(firstPerson), []);

  return (
    <div className="bi-desk" style={identityVars(identity)}>
      <fieldset className="bi-who">
        <legend>{words.ask}</legend>
        {people.map((name) => (
          <label key={name}>
            <input
              type="radio"
              name={`${id}-who`}
              value={name}
              checked={person === name}
              onChange={() => setPerson(name)}
            />
            <span>{words.people[name].who}</span>
          </label>
        ))}
      </fieldset>
      <div>
        <div ref={sheet} className="bi-sheet" aria-hidden="true">
          <Drawing person={person} shape={identity.shape} locale={locale} />
        </div>
        <dl aria-live="polite">
          {labelNames.map((name) => (
            <div key={name}>
              <dt>{words.labels[name]}</dt>
              <dd>
                <Mixed text={words.people[person][name]} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
