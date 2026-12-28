# 0023.8 Social media management: a month in one building

Part of [spec 0023](index.md). The page name is `social-media`, side Seen.

## Summary

A tower house of old Sana'a at dusk, seen straight on: five windows across, six floors, thirty windows for thirty days. A lit window is a post, and the colour of its light is the kind of post. The visitor chooses the goal of the month, and the building goes dark and lights up in another order. A press on a window brings it near, its shutters open, and the post stands inside. Lower on the page one post is changed until it is approved, six messages go into three letter boxes, and the same building shows the report at the end of the month.

**Approved prototype**: a working page the owner tried and approved on 2026-12-28. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The month**
- **AC-H1 Whole first.** The server HTML shows the `h1`, the summary, the quote button and the finished picture of the house with the launch month lit. It needs no code to look finished. The site's own header stays.
- **AC-H2 Three goals.** Launch, Ramadan and national day are real radios. Each has fifteen posts. A new goal darkens the building from the top floor down and lights the new month in the order of its days. What the visitor moved is kept for each goal until a reload.
- **AC-H3 Thirty windows.** Each window is a real button named by its day and its kind, or by its day and "no post". Day 1 is the top window at the reader's start, in both directions. The house is one tab stop, and the arrow keys move between windows.
- **AC-H4 Real light.** The house is drawn once at dusk and its windows are drawn lit in four groups. The browser adds them, each window with its own colour and strength. A lit window shows a small picture of its post.
- **AC-H5 A window opens.** The picture goes toward the pressed window, the big window comes to rest, its shutters turn, and the post stands inside with its day, kind, format, sentence and time. Previous, next, one day earlier, one day later and close are real buttons. Escape closes, and the focus returns to the window.
- **AC-H6 Moving a post.** A lit window is dragged to another day, or moved by the two buttons. On a day that has a post the two change places. A post tied to its date stays and the page says so.
- **AC-H7 Four kinds.** Pressing a kind keeps its windows lit, dims the others and says the number. The colour is never the only sign: the name is always written.
- **AC-H8 Without the live picture.** Without WebGL, or when the browser takes the graphics away, the windows still light, change and open over the still picture, and no sentence says something that does not happen. When the graphics come back, so does the live picture.
- **AC-H9 Invented, and said.** The page says that the scene is drawn by computer, that the shop is invented and that its posts were written for this page.

**The rest of the example**
- **AC-H10 One post.** Tone, length, picture and place are real radios. The place changes the shape of the picture: 4 to 5, 9 to 16, 16 to 9, 1 to 1. Approving puts a seal and a time on it. Any later change removes the seal and says that a new approval is needed.
- **AC-H11 Six messages.** Each goes into one of three letter boxes: we reply, we pass it to your team, or we hide and report it. The answer and the reason are written beside the boxes. A message can be pressed or dragged, and pressed again.
- **AC-H12 The report.** The same building, with each window as bright as its result, for three measures. The best and the lowest window carry the number of their day, and the same number starts their sentence. When the visitor has moved a post, the numbers follow the post. One button shows the plan of the next month. The page says that the results are invented, and gives no figures.

**Answers**
- **AC-H13** The comparison of an employee of your own and an outside team, what the client receives each month, what affects the cost and what we need, the six stages as the floors of a cut open house, related work when there is any, questions, the quote block and other services. The page says when an employee is the better choice.
- **AC-H14 Wording for Saudi Arabia.** In the Saudi editions the local tone of the post is in a plain Saudi dialect, the question of who films says how filming in the Kingdom is arranged, and two more questions answer how we work from Yemen and what we ask of a creator. Nothing suggests an office in Saudi Arabia.
- **AC-H15 Sizes and access.** No sideways scrolling from 360 to 1920 wide. On a phone the open window and its post are in view together. Dragging on a phone needs a press held for a moment, so the page still scrolls. Everything works by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text over pictures meets 4.5 to 1. What a control changed is announced once. Nothing plays by itself except one short entrance.
- **AC-H16 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. The still first picture is at most 64 KB on a wide screen and 96 KB on a phone. The live layers are asked for only after the page is ready: at most 300 KB on a wide screen and 190 KB on a phone, the small pictures of the posts aside (44 KB). The big window with its shutters and light is at most 110 KB. A picture of a post is at most 64 KB and loads only when its window opens or its section is near.

## Design

**Order of the sections**: the month, how it works, one post, comments and messages, the report, the comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/social-media/`:

| File | Holds |
|---|---|
| `social-media-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed, with the local tone for each market |
| `plan.ts` | the example as data: months, kinds, formats, hours, results, the place of each message |
| `month-state.ts` | pure: goal, posts by day, moves, kinds, the open window and the sentence, as one reducer. Tested |
| `post-state.ts` | pure: tone, length, picture, place and the approval. Tested |
| `report-state.ts` | pure: strength of each window for a measure, the marked posts, the next month. Tested |
| `lamps.ts` | pure: what each of the thirty lamps does over time. Tested |
| `pictures.ts` | each file, its size, the places of the windows, boxes and floors in it, and its weight limit |
| `house-engine.ts` | the light of the house in a small WebGL program, used by the stage and by the report |
| the stage, the post, the messages, the report, the steps | one server part each, and a live part where something moves |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| the styles | prefix `sm-` |

**State**: one reducer for the month, shared by the stage and the report, and one for the post. No storage; a reload starts again.

**The light**: windows are split into four groups, `(row % 2) * 2 + (column % 2)`, each a grey picture of its windows lit in white. Two windows of one group are always two apart, so the light at a pixel belongs to the nearest window of that group. The browser adds `dusk + sum of colour(window) * group`, then one tone curve.

**The big window**: its glass takes the light of the post's kind. The picture of that light is worked out once for each kind, a few rows at a time, so the page never stands still for it.

**Pictures** in `public/art/social/`, made by `npm run art:social` from the studio scenes. The still pictures are taken from the page's own light, so the live picture starts exactly where they end. No people, no letters, no flags, no religious signs, no real brand.

**Movement**: the lamps and the camera move by time in a `requestAnimationFrame` loop or by the Web Animations API, and stop at rest, off screen and in a hidden tab. At `light` lights fade together and windows open with a fade; at `still` every change lands at once. No movement goes through React state. No GSAP.

**Without JavaScript**: the still picture, the launch month as an ordered list, the post with its three tones, the messages with box, answer and reason, the three measures with their findings, and all answers are readable. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| The shop, its posts, messages and results | `words.ts` and `plan.ts`, invented and said to be |
| The local tone | `words.ts`, by the market of the edition |
| Comparison, receive, cost, needs, steps | the dashboard fields of spec 0023 |
| Questions | published `faq` documents, filtered by market, as on every page |

**Critical tests**: each month has fifteen posts on fifteen different days and both languages have a sentence for each (**AC-H2**); a move, an exchange and a refused move (**AC-H6**); months keep their own moves (**AC-H2**); the names of the thirty windows (**AC-H3**); the count of each kind (**AC-H7**); a change after the approval removes it (**AC-H10**); every message has one box (**AC-H11**); the best and the lowest result agree with the sentences for every measure, also after a move (**AC-H12**); the server HTML holds every post, message and finding (**AC-4**); the Saudi editions show the Saudi tone and never the Yemeni one (**AC-H14**); an empty service leaves no empty section (**AC-H13**); picture and chunk weights (**AC-H16**).

## Sources

- Access without a password: Meta lets a client give an agency access to a Page and an Instagram account, keep ownership and remove the access ([Shopify's guide](https://www.shopify.com/ca/blog/business-manager-facebook), [Leadsie's guide](https://www.leadsie.com/blog/give-meta-business-portfolio-access)). Other platforms differ, so the page says "where the platform allows it".
- Adverts by individuals in Saudi Arabia need the Mawthooq licence ([Saudipedia](https://saudipedia.com/en/what-is-the-mawthooq-license), [Saudi Gazette](https://saudigazette.com.sa/article/625768)). The page speaks only of the creator's licence and says nothing about a company's own account, where the sources are not clear.

## For the team to confirm before launch

- You take access through the platform's settings and do not ask for passwords where that is possible.
- You do not buy followers or likes.
- You reply to comments and messages within agreed hours.
- The files of each month are handed over in a folder in the client's name.
- The advertising budget is paid by the client directly to the platform.
- When a plan for Saudi Arabia needs a creator, you ask for their Mawthooq licence before the advert goes out.

## Follow-up

- The owner tries opening and dragging a window on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
