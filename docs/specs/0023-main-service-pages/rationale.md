# 0023. Main service pages: why

## Context

The shared page from [spec 0019.1](../0019-built-seen-worlds/0001-door-pages.md) shows every service the same way. The owner asked for the main services to be something special, in the design and for search engines and AI readers, and kept the shared page for the rest. The owner approved the list of eight services, the idea for each, and the Web development prototype with its "Why us" section on 2026-12-25.

## Options considered

1. **One route, a field picks the page (chosen).** The address never changes, the gate, drafts, metadata and sitemap stay in one place, and an editor can go back to the shared page at any time.
2. **A route per service, such as `/web-development`.** Clean code, but it changes addresses, needs its own gate, metadata and sitemap entry eight times, and an editor cannot switch it.
3. **A page builder with blocks in the dashboard.** The site had this in spec 0008 and dropped it for templates in spec 0019. The examples here are single pieces of work, not blocks to rearrange.

## Rationale

The working example is what makes each page worth remembering, and it is code. The answers around it are what a client and a search engine need, and they are content. The field keeps the two apart. Choosing by field and not by slug means a renamed service keeps its page.

The new answers are fields on every service, not on one page, because cost, needs, steps and a comparison are useful for all sixteen services. The shared page will show them in the last step.

Google stopped showing questions as a special result in May 2026 and says it does not use `llms.txt`. Both stay because they cost little and other readers use them. Neither is presented to clients as a ranking method.

## Reversibility

Clearing the "Page" field brings the shared page back in one publish.
