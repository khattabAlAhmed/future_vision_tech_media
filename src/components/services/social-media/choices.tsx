"use client";

import { useId } from "react";

/** Real radios, each a word to press. The styles say how they look. */
export function Choices<Name extends string>({
  className,
  legend,
  isLegendHidden,
  names,
  words,
  value,
  onChoose,
}: {
  className: string;
  legend: string;
  isLegendHidden?: boolean;
  names: readonly Name[];
  words: Readonly<Record<Name, string>>;
  value: Name;
  onChoose: (name: Name) => void;
}) {
  const id = useId();
  return (
    <fieldset className={className}>
      <legend className={isLegendHidden ? "sr-only" : undefined}>
        {legend}
      </legend>
      <div>
        {names.map((name) => (
          <label key={name}>
            <input
              type="radio"
              name={id}
              value={name}
              checked={name === value}
              onChange={() => onChoose(name)}
            />
            <span>{words[name]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
