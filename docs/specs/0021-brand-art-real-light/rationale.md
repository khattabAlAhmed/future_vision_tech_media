# 0021 Rationale

## Context

Spec 0020 was built in full and its checks pass, yet the owner asked for it to be designed again, expecting clearly better work. A review of the live preview page showed why. The rules left two flat tones, one line weight and six angles, so a website, a phone, a shop and a server all became a small tilted diamond on a board that was four fifths empty. The Seen emblem was a fan of coloured triangles. More care with the same recipe would give the same result.

The forces: the owner wants art that feels professional, surprising and Yemeni. Phones on slow networks must stay fast. The site has a dark and a light theme and two directions. There is no illustrator, and pictures must be ours. The owner has ruled out Playwright because it is slow.

## Options considered

### Option 1: Objects modelled in code, rendered ahead of time, shipped as pictures

**Pros**: real light, glass and metal; a light download; the source lives in the repo; no licence; any size later, print included.
**Cons**: a render step for each change; two versions of each piece; shapes written as code are slow to learn.

### Option 2: The same objects as engraved lines (sample B)

**Pros**: strong character; one file fits both themes; sharp at any size.
**Cons**: loses the glass, the brass and most of the colour; the sample files were about 2.5 MB each and would need heavy rework to be usable.

### Option 3: Live 3D in the page

**Pros**: turns with the pointer; follows the theme.
**Cons**: heavy script and battery cost on phones; the light would be much poorer than a rendered picture; the hero already spends that budget.

### Option 4: Pictures from an image generator

**Pros**: quick to make.
**Cons**: hard to keep 20 pieces in one hand, to keep the V exact, or to change one detail later; reads as machine made, which the owner dislikes.

## Rationale

Option 1 won because the owner compared real samples of 1 and 2 beside today's art and picked it. It is also the only one that gives real light to a slow phone, since the phone only shows a picture. At 960 wide the samples weighed 31 and 36 KB, inside the budget.

The icons were first going to stay as drawings with small changes. The owner added them to the redesign, so they get their own part. They stay vector, because a 24 px picture cannot be sharp on every screen or follow the text colour.
