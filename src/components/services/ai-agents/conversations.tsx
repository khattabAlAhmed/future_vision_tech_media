import type { ConversationsWords } from "./words";

/** What happens to the customers' conversations (AC-A10). */
export const Conversations = ({ words }: { words: ConversationsWords }) => (
  <section className="web-section wa-raised" aria-labelledby="aa-data">
    <div className="web-wrap aa-data">
      <div className="aa-stay">
        <h2 id="aa-data" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <ul>
        {words.points.map(({ title, text }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
