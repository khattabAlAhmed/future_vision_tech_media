import type { ServiceComparison } from "@/components/worlds/service-parts";

import { AnswerSection } from "./answer-section";
import type { SectionGround } from "./answers-order";
import type { CompareWords } from "./words";

/**
 * The rows alone, for a page that shows them in a section of its own. On a
 * phone each row becomes a group with the two names over its cells. The roles
 * say what the elements already are, because a browser forgets a table whose
 * cells are set out as blocks.
 */
export function CompareTable({
  comparison: { other, ours, rows },
  labelledBy,
}: {
  comparison: ServiceComparison;
  /** The id of the heading that names the table. */
  labelledBy: string;
}) {
  return (
    <table role="table" aria-labelledby={labelledBy} className="wa-table">
      <thead role="rowgroup">
        <tr role="row">
          <td role="cell" />
          <th role="columnheader" scope="col">
            {other}
          </th>
          <th role="columnheader" scope="col">
            <span className="web-cut">{ours}</span>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => (
          <tr key={row.key} role="row">
            <th role="rowheader" scope="row">
              {row.label}
            </th>
            <td role="cell" data-name={other}>
              {row.other}
            </td>
            <td role="cell" data-name={ours}>
              {row.ours}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The usual choice beside ours. */
export function Compare({
  comparison,
  ground,
  words,
}: {
  comparison: ServiceComparison;
  ground: SectionGround;
  words: CompareWords;
}) {
  return (
    <AnswerSection labelledBy="web-compare" ground={ground}>
      <div className="web-head">
        <h2 id="web-compare" className="web-h2">
          {words.title}
        </h2>
        {comparison.intro ? <p>{comparison.intro}</p> : null}
      </div>
      <CompareTable comparison={comparison} labelledBy="web-compare" />
    </AnswerSection>
  );
}
