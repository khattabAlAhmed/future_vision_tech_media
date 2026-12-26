# 0023.5 Custom systems: build yours

Part of [spec 0023](index.md). The page name is `custom-systems`, side Built.

## Summary

A machine of enamel and brass with empty bays. The visitor chooses a field (clinic, charity, shop or event hall) and adds the parts they need, such as appointments, stock and reports. One press on the big button enters one piece of information, and it runs through every part. A brass key changes the role, and shutters close over what that person may not see. The machine then prints a sheet with the choices, which the visitor can send as a request. Lower on the page: a roller that turns a messy Excel list into a clean record, examples by field, and the systems it connects to.

**Approved prototype**: a working page the owner tried and approved on 2026-12-26. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The machine**
- **AC-C1 Whole first.** The server HTML shows the `h1`, the summary, the quote button, the four fields, the seven parts with a line about each, and the machine as a clinic with its first three parts running. It needs no code to look finished. The site's own header stays.
- **AC-C2 Build it.** Each part can be added and removed, from the list or in its own bay, and both always agree. Every part has one fixed place, so every combination looks right. Changing the field keeps the parts and changes their content.
- **AC-C3 Entered once.** The big button enters one new thing. It reaches each part that is there, in one order, and each takes it in its own way: a new row, a count that grows, stock that drops, a message. The sentence names the parts that changed (stock changes only where the entry takes something from the shelf). With no parts it says so, and nothing is entered.
- **AC-C4 The key.** Three roles for each field. The first sees everything. For the others, shutters close over the parts outside their role, and a closed part is hidden from assistive technology too. A new entry still reaches closed parts.
- **AC-C5 The sheet.** The machine prints the field, the parts and the roles. The visitor can send it by WhatsApp or by email, with exactly those choices written in the message. Only the ways that site settings holds are shown. With neither, the sheet leads to the contact page. It is a dialog: focus moves to it, Escape closes it, and focus returns.
- **AC-C6 Nothing leaves the page by itself.** Nothing is sent or saved until the visitor sends the message from their own app, and a reload starts again. The page says that the names and numbers are made up.

**The rest of the example**
- **AC-C7 The roller.** Seven rows as they come in a real file. Behind the roller each row is clean, with its state: ready, merged with its duplicate, or waiting for a decision. The counts come from the rows. A missing value stays missing and is said to be. The roller moves by hand and with the arrow keys.
- **AC-C8 Examples by field.** One table: six fields, what the system runs, and who uses it.
- **AC-C9 Connections.** Six kinds of systems it connects to. The page says each link is checked before the scope is approved.

**Answers**
- **AC-C10** The comparison of ready made software and a custom system, what the client receives, what affects the cost and what we need, six stages on a brass dial, related work when there is any, questions, the quote block and other services. The page says when ready made software is enough.
- **AC-C11 Sizes and access.** No sideways scrolling from 360 to 1920 wide. On a phone the machine is the tall one and fits on one screen. Everything works by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1. What a control changed is announced once.
- **AC-C12 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. The machine and the dial are at most 84 KB each, any other picture at most 32 KB. Only the machine that fits the screen loads, and the pictures below the first screen load only near it.

## Design

**Order of the sections**: machine, how it works, the roller, examples by field, connections, the comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/custom-systems/`:

| File | Holds |
|---|---|
| `custom-systems-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `machine-state.ts` | pure: the field, the parts, the entries, the role and the sheet, as one reducer, and the way an entry travels. Tested |
| `request.ts` | pure: the message with the choices. Tested |
| `rows.ts` | pure: the counts of the rows and what the roller has passed. Tested |
| `pictures.ts` | each file, its size, the bays, the console, the rails and the studs, and its weight limit |
| `machine.tsx`, `machine-live.tsx`, `screens.tsx`, `run-engine.ts` | the first screen: server first view, client movement |
| `roller.tsx`, `roller-live.tsx`, `fields.tsx`, `connections.tsx`, `dial.tsx`, `dial-live.tsx` | the other sections |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| `machine.css`, `sections.css` | styles, prefixes `cs-` |

**State**: one reducer for the machine and one position for the roller. No storage.

**The request**: `whatsappHref()` and `mailtoHref()` from `src/lib/contact.ts`. The message has the paper's title, the field, the parts and the roles, each on a line of its own, in the language of the page. Its words are the ones on the sheet.

**Pictures** in `public/art/systems/`, made by `scripts/art/systems-page.mjs` from the studio scenes `machine.glsl`, `plate.glsl`, `console.glsl`, `roller.glsl` and `dial.glsl` (drafts in `art/pieces.mjs`). The machine is the same in both directions; the first bay is the right one in Arabic.

**Movement**: parts drop in, shutters roll and the sheet feeds by CSS or the Web Animations API. The bead of light moves by the same API and lands at once when the tab is hidden or another press comes. The needle and the roller move by time in a `requestAnimationFrame` loop that stops at rest, off screen and in a hidden tab. No movement goes through React state. At `light` parts fade and change together; at `still` everything lands at once. No GSAP.

**Without JavaScript**: the machine with its three parts, the seven parts with a line about each, the clean table with its states and the values as they came, and all answers are readable. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| Fields, parts, roles, names and numbers on the screens, the rows of the file | `words.ts`, invented and said to be |
| The counts under the roller | counted from the rows |
| Examples by field, connections | `words.ts` |
| The request's number and address | published site settings |
| Comparison, receive, cost, needs, steps, questions | the dashboard fields of spec 0023 |

**Critical tests**: an entry reaches exactly the parts that are there, once each and in order, for every combination of parts (**AC-C3**); counts and stock add up after any order of actions, and stock never goes below zero (**AC-C3**); a role sees its own parts and no other (**AC-C4**); the message holds the field, the parts and the roles that are on the sheet, and nothing else (**AC-C5**); each way to send shows only when site settings holds it (**AC-C5**); the counts of the rows (**AC-C7**); the server HTML holds every field, part, row and connection (**AC-4**); an empty service leaves no empty section (**AC-C10**); picture and chunk weights (**AC-C12**).

## Sources

- Fatoora, wave 25: businesses with taxable revenue above SAR 187,500 in any year from 2022 to 2025 connect by 1 February 2027. From [ZATCA's notice](https://zatca.gov.sa/en/MediaCenter/News/Pages/Wave25-E-invoicing.aspx). New waves are announced through the year, so read it again before launch and after each announcement.

## For the team to confirm before launch

- The current Fatoora wave, its limit and its date.
- You offer links to fingerprint devices, accounting software and payment gateways.
- A system can keep working without internet for chosen parts.
- You host the system in the client's name, and hand over the source files and accounts.
- You follow a real working day with the client's team before designing, in person or remotely.

## Follow-up

- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
