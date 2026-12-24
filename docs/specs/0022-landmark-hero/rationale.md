# 0022 rationale

## Context

The V hero from spec 0012 was built by an earlier model and the owner asked for it to be designed again. Three directions were tried inside the real page. The owner liked the V as a monument with the eye as its sun, but not the sand around it, and asked for a digital world of famous places in Yemeni cities that moves and answers the mouse and clicks. After playing with the prototype they approved it and asked for a Saudi version.

## Options considered

### Option 1: hand written WebGL2, a world of blocks
One box shape drawn about 3,500 times in one call, with real shadows and light. **Pros**: about 16.5 KB, no package, fully interactive, suits the "digital" look. **Cons**: shader code to look after, and shape detail is limited to blocks.

### Option 2: three.js or React Three Fiber
**Pros**: more people know it. **Cons**: larger alone than spec 0005's whole 80 KB budget.

### Option 3: a path traced picture with light layers mixed by the pointer
**Pros**: the finest light. **Cons**: nothing in it can truly move, which is what the owner asked for.

## Rationale

Option 1 is the only one that is interactive and fits the budget. Drawing the still pictures from the same code means weak devices see the same world, and the live scene can take over without a jump.

Two choices differ from the first prototype. Landmarks no longer fly apart when clicked: Yemeni cities have been bombed, and a city bursting into pieces could hurt the people this site is for. And holy places are left out of the Saudi world, because they should not be toys.

A Saudi scene does not break the honesty rule: it greets the visitor with their own country, says nothing about offices or clients, and the Yemeni identity stays in the text and the contact details.

## References

- Prototype measurements on Intel UHD 630, 2026-12-24.
- Specs 0005, 0012, 0017 and 0021.
