# 0023.4 AI agents: watch it think

Part of [spec 0023](index.md). The page name is `ai-agents`, side Built.

## Summary

Six company papers lie on a dark desk under a brass reading lamp. The visitor picks a customer's message, written in Yemeni or Gulf Arabic. The lamp swings to the paper that holds the answer and marks the line, and the reply appears with the name of its source. Take that paper away and ask again: the assistant says it found nothing and passes the question to a person. Lower on the page: a switchboard that joins channels to systems, the limits of the assistant, and what happens to the conversations.

**Approved prototype**: a working page the owner tried and approved on 2026-12-26. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The desk**
- **AC-A1 Whole first.** The server HTML shows the `h1`, the summary, the quote button, the six messages, the six papers with all their lines, and the first message already answered with its source. It needs no code to look finished. The site's own header stays.
- **AC-A2 Ask.** Pressing a message moves the lamp to the papers it reads, marks the lines that hold the answer, prints what the assistant did, and shows the reply with the name of the paper and the line. Pressing another message starts that one at once, and nothing piles up.
- **AC-A3 No paper, no answer.** Every paper can be taken away and put back, except the fixed instructions. When the paper a message needs is away, the assistant says it found no answer and passes the question to the team. It never answers from a paper that is not there.
- **AC-A4 A person takes over.** A request for a discount and a complaint go to the right team with a summary, and the reply promises nothing. The slip lands in the team's tray, the newest on top.
- **AC-A5 The hand on the lamp.** With a mouse, at full motion, the visitor can move the lamp over the papers, and it returns by itself. At rest the lamp's head never covers a word.
- **AC-A6 It says what it is.** The page says that the showroom is invented and that the questions and answers are written in advance. No message leaves the page, no AI service is called, and a reload starts again.
- **AC-A7 Both markets.** On `ye` the first message is a Yemeni one. On `sa` the Gulf messages come first. The same six are on both.

**The rest of the example**
- **AC-A8 The switchboard.** Four channels and four systems. One cord joins a channel to a system, and a sentence says what the assistant can do between them, with a note about the channel. A plug can be moved by hand, by pressing a name, or with the arrow keys. All sixteen pairs read well.
- **AC-A9 The limits.** Three lists: what it does by itself, what it passes to the team, and what it does not do. The page says plainly that any AI assistant can make mistakes.
- **AC-A10 The conversations.** What the customer is told, the AI provider, training, storage and deletion, and data in Saudi Arabia.

**Answers**
- **AC-A11** The comparison of ready replies and an AI assistant, what the client receives, what affects the cost and what we need, six stages under six hanging lamps, related work when there is any, questions, the quote block and other services. The page says when ready replies are enough.
- **AC-A12 Sizes and access.** No sideways scrolling from 360 to 1920 wide. Everything works by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1, also on the papers far from the lamp. What a control changed is announced once.
- **AC-A13 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. A lamp part or a paper is at most 32 KB, and the pictures below the first screen load only near it.

## Design

**Order of the sections**: desk, how it works, the switchboard, the limits, the conversations, the comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/ai-agents/`:

| File | Holds |
|---|---|
| `ai-agents-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `showroom.ts` | pure: the papers, which lines each message reads, whom it is passed to, and the order for each market |
| `desk-state.ts` | pure: the message asked, papers away, the reply, what was printed and the tray, as one reducer. Tested |
| `lamp.ts` | pure: the two arms from base to head, the resting place, and the spring. Tested |
| `cord.ts` | pure: the hanging cord. Tested |
| `pictures.ts` | each file, its size, its anchors, and its weight limit |
| `desk.tsx`, `desk-live.tsx`, `lamp-engine.ts` | the first screen: server first view, client movement |
| `board.tsx`, `board-live.tsx`, `limits.tsx`, `conversations.tsx`, `lamps.tsx`, `lamps-live.tsx` | the other sections |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| `desk.css`, `sections.css` | styles, prefixes `aa-` |

**State**: one reducer for the desk, and one choice of two names for the switchboard. No storage.

**Pictures** in `public/art/agents/`, made by `scripts/art/agents-page.mjs` from the studio scenes `desk.glsl`, `board.glsl` and `pendant.glsl`, which share `desk-room.glsl` (drafts in `art/pieces.mjs`).

**Movement**: the lamp and the cord move in one `requestAnimationFrame` loop each, written straight to their elements, stopped at rest, off screen and in a hidden tab, and never through React state. At `light` the lamp fades from place to place; at `still` everything lands at once. No GSAP.

**On a phone** the messages are a row of slips to swipe, and the papers are one pile with their names as tabs; the one being read comes to the front. On a handover the tray stands right under the reply.

**Without JavaScript**: the six messages each stand with their reply and source, all papers are lit, and the names of all channels and systems are there with their sentences. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| The papers, the messages, the replies, the slips | `words.ts` and `showroom.ts`, invented and said to be |
| Which message is first | the market of the edition |
| Channels, systems, limits, the conversations | `words.ts` |
| Comparison, receive, cost, needs, steps, questions | the dashboard fields of spec 0023 |
| Quote links | published site settings |

**Critical tests**: a message is never answered from a paper that is away, for every message and every set of papers (**AC-A3**); a handover names its team, adds one slip and promises nothing (**AC-A4**); each marked line exists in its paper (**AC-A2**); the order for each market holds the same six (**AC-A7**); the two arms always reach the head, and the elbow never jumps (**AC-A5**); the server HTML holds every message, reply, paper, channel and system (**AC-4**); an empty service leaves no empty section (**AC-A11**); picture and chunk weights (**AC-A13**).

## Sources

- WhatsApp since 15 January 2026: general AI assistants are ruled out, a company's own customer service is allowed. Free replies for 24 hours after the customer's last message, then approved templates. The policy asks for a clear way to reach a person when replies are automatic. Read the [platform terms](https://www.whatsapp.com/legal/business-solution-terms) and the [messaging policy](https://whatsappbusiness.com/policy/) again before launch.
- Moving personal data outside Saudi Arabia: the Personal Data Protection Law and its transfer rules, from [SDAIA](https://sdaia.gov.sa/en/SDAIA/about/Pages/RegulationsAndPolicies.aspx).

## For the team to confirm before launch

- A Yemeni number can be registered on the WhatsApp Business Platform. If not, the question about the current number needs a clearer answer.
- Which AI provider you use, and that its paid terms say conversations are not used for training.
- You offer Instagram messages, an assistant for staff, order lookups and booking an appointment.
- The six messages sound natural in Yemeni and in Gulf Arabic.
- Clients receive a test list, and a record of conversations with the source of each answer.

## Follow-up

- When the site's own assistant is built (scope feature 23), the page may offer it beside the example. Until then nothing here is a live chat.
- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
