import type { Locale } from "@/lib/i18n/editions";

import { PostLive } from "./gate";
import { Iso } from "./parts";
import { tones } from "./plan";
import type { PostWords } from "./words";

/** One post, changed until it is approved (AC-H10). */
export function Post({
  locale,
  words,
  shop,
}: {
  locale: Locale;
  words: PostWords;
  shop: string;
}) {
  return (
    <section
      aria-labelledby="sm-approve"
      className="web-section wa-raised sm-approve"
    >
      <div className="web-wrap">
        <PostLive locale={locale} words={words} shop={shop}>
          <h2 id="sm-approve" className="web-h2">
            {words.title}
          </h2>
          <dl className="sm-plain">
            {tones.map((tone) => (
              <div key={tone}>
                <dt>{words.tones[tone]}</dt>
                <dd>
                  <Iso text={words.text[tone].full} locale={locale} />
                </dd>
              </div>
            ))}
          </dl>
        </PostLive>
      </div>
    </section>
  );
}
