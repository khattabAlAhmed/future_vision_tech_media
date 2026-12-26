# 0023.3 Mobile apps: a phone you can use

Part of [spec 0023](index.md). The page name is `mobile-apps`, side Built.

## Summary

The visitor books an appointment in a sample app for a car service center. Then they slide a brass switch and cut the internet: the wire falls, the garage goes dark, and the phone keeps working. They book again, turn the internet back on, and the saved booking reaches the center by itself. On a real phone the sample fills the screen. Lower on the page: one screen as iPhone and Android draw it, and a route map from development to both stores and the updates after them.

**Approved prototype**: a working page the owner tried and approved on 2026-12-26. The build ports it to typed code; after that the code is the reference and the prototype is not kept in the repo.

## Requirements

**The stage**
- **AC-M1 Whole first.** The server HTML shows the `h1`, the summary, the quote button, the phone with its three services, the lit garage and the switch. It needs no code to look finished. The site's own header stays.
- **AC-M2 Book.** Service, then day and time, then confirm. Days and times come from the visitor's own clock, and a time that has passed or is already booked cannot be picked. Bookings are listed and can be cancelled.
- **AC-M3 The internet is cut.** The switch is a real `role="switch"`. Off: nothing reaches the center, a booking is kept on the phone and says it is waiting. On: the waiting bookings are sent in order, and each changes to received. If the device itself loses its connection, the switch follows it.
- **AC-M4 Cancelling while cut off** removes the booking from the phone at once and from the center when the internet returns.
- **AC-M5 Full screen.** On a phone a button above the sample opens the same app over the whole screen, with the switch and a close button. It is a dialog: focus stays inside, Escape closes it and focus returns to the button. What was booked stays.
- **AC-M6 Nothing leaves the page.** No booking is sent or saved, and a reload starts again. The page says that the app is a sample.

**The rest of the example**
- **AC-M7 One app, two systems.** The same screen is drawn as iPhone and as Android, with a brass line between them that can be dragged and moved with the arrow keys. No logo of Apple or Google is used.
- **AC-M8 The route.** Two lines, App Store and Google Play, from development through four stops each to the published app, then on through the updates. It is a list in the HTML; the lines are decoration, measured from the stops, and drawn once when first seen. It lies down on a computer and stands up on a phone.
- **AC-M9 True to the stores.** The requirements are the stores' own, and the page says that Apple and Google decide on acceptance and on time. It never promises either.

**Answers**
- **AC-M10** The comparison of a mobile website and an app, what the client receives, what affects the cost and what we need, the steps, related work when there is any, questions, the quote block and other services. The page says when a website is enough.
- **AC-M11 Both markets.** The question about opening the store accounts is asked by a Yemeni company on `ye` and by a Saudi one on `sa`.
- **AC-M12 Sizes and access.** No sideways scrolling from 360 to 1920 wide. Everything works by keyboard. Every control has a name, a visible focus and a target of at least 44 pixels. Text meets 4.5 to 1, on the lit stage and on the dark one. What a control changed is announced once.
- **AC-M13 Weight.** The page's own code is at most 30 KB compressed, its styles at most 12 KB. A garage picture is at most 90 KB and only the lit one of the current theme loads at first; the dark one loads before it is needed. The phone is at most 50 KB, a part at most 16 KB.

## Design

**Order of the sections**: stage, how it works, the two systems, the route, the comparison, what you receive, cost and needs, steps, related work, questions, quote, other services.

**Files** in `src/components/services/mobile-apps/`:

| File | Holds |
|---|---|
| `mobile-apps-page.tsx` | server: puts the sections in order |
| `words.ts` | every word that belongs to a control or an example, both languages, typed |
| `booking-state.ts` | pure: the screens, bookings, what waits and what arrived, as one reducer. Tested |
| `slots.ts` | pure: days, times and which are open, from a given moment. Tested |
| `cord.ts` | pure: the wire as a chain of small links. Tested |
| `route-lines.ts` | pure: the lines through the measured stops. Tested |
| `pictures.ts` | each file, its size, the lamp, the door, the screen, and its weight limit |
| `stage.tsx`, `stage-live.tsx`, `sample-app.tsx` | the stage and the app inside the phone |
| `systems.tsx`, `systems-live.tsx`, `route.tsx`, `route-live.tsx` | the two systems and the route map |
| `gate.tsx`, `page-shell.tsx` | the one door to styles and client code |
| `stage.css`, `app.css`, `sections.css` | styles, prefixes `ma-` |

**Pictures** in `public/art/apps/`, made by `scripts/art/apps-page.mjs` from the studio scenes `garage.glsl`, `phone.glsl` and `part.glsl` (drafts in `art/pieces.mjs`).

**Movement**: the wire is moved by time in one `requestAnimationFrame` loop that stops at rest, off screen and in a hidden tab, and never through React state. A bead of light carries a booking. At `light` the lights change and nothing flies; at `still` everything lands at once. No GSAP.

**Times**: written with `Intl`, Gregorian calendar and Latin digits, in both languages. The server draws no time of its own: the clock and the days appear when the page wakes, so the HTML can be cached.

**Without JavaScript**: the services, the three sentences on how it works, both systems, the whole route and all answers are readable. Controls that would do nothing are hidden with `@media (scripting: none)`.

**Value sourcing**:

| Value | Source |
|---|---|
| `h1`, summary | service `title`, `summary` |
| The sample's services, screens and messages | `words.ts`, invented and said to be |
| Days, times, the phone's clock | the visitor's own clock |
| The store requirements | `words.ts`, from the pages under Sources |
| Comparison, receive, cost, needs, steps, questions | the dashboard fields of spec 0023 |
| Quote links | published site settings |

**Critical tests**: a booking made while cut off never reaches the center before the internet returns, and then arrives once and in order (**AC-M3**); cancelling in every state (**AC-M4**); past and taken times are closed (**AC-M2**); the server HTML holds every stop and answer (**AC-4**, **AC-M8**); the market's own question (**AC-M11**); an empty service leaves no empty section (**AC-M10**); picture and chunk weights (**AC-M13**).

## Sources

- Closed testing for new personal accounts, 12 testers for 14 days: [Google Play help](https://support.google.com/googleplay/android-developer/answer/14151465)
- What an organization account needs: [Google Play help](https://support.google.com/googleplay/android-developer/answer/13628312)
- Updates target Android 16 since August 31, 2026: [Google Play help](https://support.google.com/googleplay/android-developer/answer/11926878). It changes every year, so read it again each August.
- Yemen and Saudi Arabia are supported for registration: [Google Play help](https://support.google.com/googleplay/android-developer/answer/9306917)
- D-U-N-S and the organization account: [Apple, D-U-N-S](https://developer.apple.com/support/D-U-N-S/) and [enrollment](https://developer.apple.com/programs/enroll/). The page does not mention Yemen.

## For the team to confirm before launch

- You write one app for both systems, and clients get test versions during the work.
- Crash reports reach you after launch.
- Clients receive the source files, and the store accounts are in their name.
- Whether you have opened an Apple account for a Yemeni company.

## Follow-up

- The owner tries it on a real phone.
- The dashboard needs this content before launch: `page`, the summary, `deliverables`, `steps`, `costFactors`, `needs`, `comparison` and the questions. It is written in the local showcase content and copied by hand or loaded with the owner's yes.
