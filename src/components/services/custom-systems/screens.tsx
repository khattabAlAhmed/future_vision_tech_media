import type { Locale } from "@/lib/i18n/editions";

import { entriesIn, type Machine, type PartName } from "./machine-state";
import { stockAfter, weekAfter, withEntries } from "./entries";
import { Drum, Iso, withVars } from "./parts";
import { samples } from "./samples";
import type { FieldWords, MachineWords } from "./words";

// What stands on the screen of each part (spec 0023.5, AC-C3).

export interface ScreenProps {
  machine: Machine;
  locale: Locale;
  words: MachineWords;
  onTick: (row: number, on: boolean) => void;
}

interface Own extends ScreenProps {
  own: FieldWords;
  /** How many entries this part shows. */
  entries: number;
}

/** The day, with the time it is now between the first visit and the next. */
function Book({ own: { book }, entries, locale, words }: Own) {
  const rows = withEntries(book.rows, book.add, entries).slice(-4);
  // The first row is over, until it leaves the screen.
  const next = rows.findIndex(({ place }) => place > 0);
  const isClock = /\d/.test(book.rows[0]?.[0] ?? "");
  return (
    <ol className="cs-times" data-days={!isClock || undefined}>
      {rows.flatMap(({ key, row: [time, name, kind] }, i) => [
        ...(i === next
          ? [
              <li key="now" className="cs-hand" aria-hidden="true">
                <span>{words.now}</span>
              </li>,
            ]
          : []),
        <li
          key={key}
          data-at={i < next ? "past" : i === next ? "next" : undefined}
        >
          <span className="cs-when">
            <Iso text={time} locale={locale} />
          </span>
          <b>
            <Iso text={name} locale={locale} />
          </b>{" "}
          <span className="cs-kind">
            <Iso text={kind} locale={locale} />
          </span>
        </li>,
      ])}
    </ol>
  );
}

/** A card index with the newest card in front. */
function People({ own: { people }, entries, locale, machine }: Own) {
  return (
    <>
      <p className="cs-count">
        <Drum value={samples[machine.field].people + entries} locale={locale} />
      </p>
      <ul className="cs-deck">
        {withEntries(people.rows, people.add, entries)
          .slice(-3)
          .map(({ key, row: [name, about] }) => (
            <li key={key}>
              <b>
                <Iso text={name} locale={locale} />
              </b>{" "}
              <span>
                <Iso text={about} locale={locale} />
              </span>
            </li>
          ))}
      </ul>
    </>
  );
}

function Stock({ own: { stock }, entries, locale, machine, words }: Own) {
  return (
    <ul className="cs-tubes">
      {stockAfter(machine.field, entries).map((tube, i) => {
        const count = <b>{tube.left}</b>;
        return (
          <li
            key={i}
            data-low={tube.isLow || undefined}
            data-spare={tube.isSpare || undefined}
          >
            <span>
              {locale === "ar" ? (
                <>
                  {words.left} {count}
                </>
              ) : (
                <>
                  {count} {words.left}
                </>
              )}
            </span>
            <i className="cs-glass">
              <i style={withVars({ "--v": Number(tube.level.toFixed(3)) })} />
            </i>
            <span>{stock.rows[i]}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Money({ own: { money }, entries, locale, machine }: Own) {
  const { paid, waiting } = samples[machine.field];
  return (
    <dl className="cs-tills">
      {[paid, waiting + entries].map((value, i) => (
        <div key={i}>
          <dt>{money.labels[i]}</dt>
          <dd>
            <Drum value={value} least={3} locale={locale} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Tasks({ own: { tasks }, entries, locale, machine, onTick }: Own) {
  return (
    <ul className="cs-todo">
      {withEntries(tasks.rows, tasks.add, entries)
        .slice(-3)
        .map(({ key, place, row: [task, who] }) => (
          <li key={key}>
            <label>
              <input
                type="checkbox"
                autoComplete="off"
                checked={machine.ticks.includes(place)}
                onChange={(event) => onTick(place, event.currentTarget.checked)}
              />
              <i />
              <span>
                <b>
                  <Iso text={task} locale={locale} />
                </b>{" "}
                <small>{who}</small>
              </span>
            </label>
          </li>
        ))}
    </ul>
  );
}

function Alerts({ own: { alerts }, entries, locale }: Own) {
  const [last] = withEntries([], [alerts.add], entries).slice(-1);
  return (
    <p className="cs-wire">
      <span>
        <Iso text={last?.row[0] ?? alerts.last} locale={locale} />
      </span>
    </p>
  );
}

/** It reads from the other parts, so alone it has nothing to show. */
function Report({ own: { report }, entries, machine, words }: Own) {
  if (machine.parts.length === 1)
    return <p className="cs-alone">{words.alone}</p>;
  const days = weekAfter(machine.field, entries);
  return (
    <>
      <p className="cs-total">
        <span>{report.label}</span> <b>{days.at(-1)?.count}</b>
      </p>
      <ol className="cs-bars">
        {days.map(({ count, level }, day) => (
          <li key={day}>
            <i style={withVars({ "--v": Number(level.toFixed(3)) })} />
            <span className="sr-only">{count}</span>
          </li>
        ))}
      </ol>
      <p className="cs-days">
        <span>{words.week}</span>
        <span>{words.now}</span>
      </p>
    </>
  );
}

const screens = {
  book: Book,
  people: People,
  stock: Stock,
  money: Money,
  tasks: Tasks,
  alerts: Alerts,
  report: Report,
} as const satisfies Record<PartName, unknown>;

export function Screen({ part, ...props }: ScreenProps & { part: PartName }) {
  const { machine, words } = props;
  const Inside = screens[part];
  return (
    <Inside
      {...props}
      own={words.fields[machine.field]}
      entries={entriesIn(machine, part)}
    />
  );
}
