// The words of the sections every main service page ends with (spec 0023).
// Types only: each page writes its own, in both languages, in its `words.ts`.

/** A name and one line about it. */
export interface Note {
  title: string;
  text: string;
}

export interface CompareWords {
  title: string;
}

export interface ReceiveWords {
  title: string;
}

export interface CostWords {
  cost: Note;
  needs: Note;
}

export interface StepsWords {
  title: string;
}

export interface WorkWords {
  title: string;
}

export interface FaqWords {
  title: string;
}

export interface QuoteWords {
  title: string;
  text: string;
  whatsapp: string;
  email: string;
}

export interface OthersWords {
  title: string;
}

/** One heading, or a few words, for each answer (answers-order.ts). */
export interface AnswersWords {
  compare: CompareWords;
  receive: ReceiveWords;
  cost: CostWords;
  steps: StepsWords;
  work: WorkWords;
  faq: FaqWords;
  quote: QuoteWords;
  others: OthersWords;
}
