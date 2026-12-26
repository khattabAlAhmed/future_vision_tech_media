import type { FieldsWords } from "./words";

/** The six fields in one table: what is recorded, and what is known. (AC-C8) */
export function Fields({ words }: { words: FieldsWords }) {
  const [first, second, third] = words.columns;
  return (
    <section
      aria-labelledby="cs-fields"
      className="cs-fields web-section wa-base"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="cs-fields" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">{first}</th>
              <th scope="col">{second}</th>
              <th scope="col">{third}</th>
            </tr>
          </thead>
          <tbody>
            {words.rows.map(([name, records, shows]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{records}</td>
                <td>{shows}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
