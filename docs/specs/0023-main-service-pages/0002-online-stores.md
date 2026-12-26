# 0023.2 Online stores: buy something

Part of [spec 0023](index.md). The page name is `online-stores`, side Built.

## Summary

A small sample honey shop stands on one side of a counter and its owner's screen on the other. The visitor places a pretend order, sees it arrive on the owner's side while the stock drops, and then follows it to delivery. Lower on the page, payment and delivery are explained for Yemen and for Saudi Arabia, and a brass balance helps choose between a ready made platform and a custom store.

**Approved prototype**: a working page the owner tried and approved on 2026-12-26. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The counter**
- **AC-S1 Whole first.** The server HTML shows the `h1`, the summary, the quote button, the three products with their prices, the full shelves and the empty basket. It needs no code to look finished. The site's own header stays.
- **AC-S2 The order.** Adding a product fills the basket. The visitor picks one payment and one delivery method and places the order. It crosses to the owner's side, gets a number, and the stock drops by the same amount at the same moment.
- **AC-S3 Two sides, one state.** The owner starts packing, hands over and confirms delivery. The customer's side shows each step at once. A delivered order is added to the sales of today. More than one order can be open.
- **AC-S4 Stock is honest.** Nobody can order more than what is left. A product warns when 2 or fewer are left, cannot be bought at 0, and the owner can refill it.
- **AC-S5 Two countries.** A switch changes the currency, the prices, the payment and the delivery methods. It starts with the market of the edition: Yemen on `ye`, Saudi Arabia on `sa`. Orders keep the country they were placed in, and sales are never added across currencies.
- **AC-S6 Nothing leaves the page.** No order is sent or saved, and a reload starts again. The page says that the shop is a sample, that its prices are made up and that nothing is charged.

**The two countries**
- **AC-S7 Payment and delivery.** One table: payment, delivery and what is specific to the country, for Yemen and Saudi Arabia. The market of the edition comes first. A direct link to a wallet or a gateway is described as depending on its provider.

**The balance**
- **AC-S8 It tips by what you choose.** Four reasons on each side. Each choice puts a weight on its pan, and the beam tips by the difference. The sentence under it says which one suits, and says it is level when it is. It recommends the ready made platform as readily as the custom store. The comparison table from the dashboard stands in the same section.

**The rest**
- **AC-S9 Answers.** What the client receives, what affects the cost and what we need, the steps with a parcel that moves along their rail, related work when there is any, questions, the quote block and other services.
- **AC-S10 Sizes and access.** No sideways scrolling from 360 to 1920 wide. On a phone the two sides stack, and a strip that stays in view says what just happened on the other one. The whole order can be done by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1. What a control changed is announced once.
- **AC-S11 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. A product picture is at most 60 KB, a cut out piece at most 40 KB, the largest scale part at most 75 KB. The pieces of the balance load only near it.

## Design

**Order of the sections**: counter, how it works, the two countries, the balance with its comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/online-stores/`:

| File | Holds |
|---|---|
| `online-stores-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `goods.ts` | the three products: prices in both currencies, stock, the low mark |
| `shop-state.ts` | pure: the basket, orders, stock and sales as one reducer. Tested |
| `balance.ts` | pure: the choices, the tilt and the verdict, and the geometry of the picture parts. Tested |
| `pictures.ts` | each file, its size, its solid box and anchors, and its weight limit |
| `counter.tsx`, `counter-live.tsx` | the stage: server first view, client movement |
| `lands.tsx`, `scale.tsx`, `scale-live.tsx`, `route-steps.tsx`, `route-steps-live.tsx` | the other sections |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| `counter.css`, `sections.css` | styles, prefixes `os-` |

**State**: one reducer in the client island of the counter. Another small one for the balance. No storage.

**Pictures** in `public/art/store/`, made by `scripts/art/store-page.mjs` from the studio scenes `honey.glsl` and `scale.glsl` (drafts in `art/pieces.mjs`).

**Movement**: a product, an order and a weight fly by the Web Animations API. The balance swings on its own number by time and stops at rest. At `light` things change place without flying; at `still` everything lands at once. No GSAP.

**Without JavaScript**: products, prices of the edition's market, all steps, both countries, both lists of reasons and the comparison are readable. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| Products, prices, stock, order numbers | `goods.ts` and `words.ts`, invented and said to be |
| Payment and delivery methods, the two countries, the reasons | `words.ts` |
| Comparison, receive, cost, needs, steps, questions | the dashboard fields of spec 0023 |
| First country | the market of the edition |
| Quote links | published site settings |

**Critical tests**: stock and sales always add up after any order of actions, and never go below zero (**AC-S3**, **AC-S4**); changing the country keeps old orders in their currency (**AC-S5**); the verdict follows the choices in both directions, and is level when they are equal (**AC-S8**); the server HTML holds every product, method, country and reason (**AC-4**); an empty service leaves no empty section (**AC-S9**); picture and chunk weights (**AC-S11**).

## For the team to confirm before launch

- The payment methods for Yemen you have really connected: which wallets, and by which link.
- Prices that follow the exchange rate of each area is something you offer.
- What Saudi payment gateways asked your clients for. The text follows [Moyasar's own answers](https://www.moyasar.com/en/resources/faqs).
- Registering a store with the Saudi Business Center, and showing its number, is described as it works today.
- When a store is moved, its orders and old links are kept.
- A sales report by city, a stock alert and an Excel upload are part of a normal store.

## Follow-up

- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
