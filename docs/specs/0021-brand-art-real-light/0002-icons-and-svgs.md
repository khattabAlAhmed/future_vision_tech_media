# 0021.2 Icons and SVGs

## Summary

Every icon on the site is redrawn as one family of small solid shapes, like pieces cut from the same metal and glass as the big pictures. They replace both the thin line marks and the stock Phosphor icons. Only the logos of other companies (WhatsApp, YouTube and the like) stay as they are, because their owners do not allow changes.

## Requirements

- **AC-I1**: The style. An icon is built from filled shapes, never strokes. It has a main face in `currentColor`, an optional shaded face (the same colour at 55%) that gives it one fold or one side, and at most one accent part in `--icon-accent`. Corners are crisp. Parts are separated by a clear gap, never by a line. The light side is the upper left, as in the pictures.
- **AC-I2**: Clear when small. The grid is 24 units, the art sits between 1.5 and 22.5, no part is thinner than 1.75 units and no gap is narrower than 1.25. Each icon must be named correctly from its outline alone at 24 px. A service's icon shows the hero part of its scene in 0001, or its simplest outline.
- **AC-I3**: The set.
  - Doors: `built`, `seen`. Brand: `play`, `pause`, `quote`, `arrow`, `arrow-out`, `email`, `phone`, `chat`.
  - Services: the 16 `service.glyph` names. Gulf topics: `contract`, `payment`, `meetings`, `reply`, `remote`.
  - Interface, new, replacing Phosphor: `caret`, `menu`, `close`, `check`, `warning`, `sun`, `moon`, `volume`, `volume-off`, `expand`, `collapse`, `captions`. These have no accent and no shaded face.
- **AC-I4**: `BrandIcon` takes `name`, `size` (`xs` 16, `sm` 24, `md` 32, `lg` 48), `label?`, `id?`, `mirror?`, `className?`. `xs` is for interface icons only. `arrow`, `arrow-out` and a `caret` turned sideways mirror in Arabic; nothing else does. `ServiceGlyph` keeps its fallback to the door icon. The Studio list preview uses it with no site CSS, so every colour has a fallback.
- **AC-I5**: `--icon-accent` is amber on Built and shared pages and coral on Seen pages, with a darker value on light grounds, set in all four theme blocks. An accent never carries meaning alone. Inside a button the accent is `currentColor`.
- **AC-I6**: Phosphor stays only for `WhatsappLogo`, `XLogo`, `LinkedinLogo`, `InstagramLogo`, `FacebookLogo`, `TiktokLogo`, `YoutubeLogo`, `BehanceLogo`. The existing allowlist test is cut down to these.
- **AC-I7**: The shell sprite still draws each shared icon once and shows it by reference.
- **AC-I8**: State icons in the same style: `sending`, `sent`, `failed`, the loader and the four faces of the assistant. They keep the behaviour of 0020 AC-Y3 to AC-Y5.
- **AC-I9**: The other drawings:
  - The reel's previous and next chevrons use `caret`.
  - `FacetDivider` steps at the V's own 35.7° edge with a small solid facet at the step.
  - `CornerFacets` on work cards becomes a folded corner with a lit and a shaded face.
  - The `trim` and `glass` tiles are redrawn as solid cut pieces with uneven spacing, so no grid shows.
  - Any plain sign drawn by a CSS border or a text character (a checkbox tick, an external link arrow) uses an icon.
- **AC-I10**: The country map keeps its data, pins, keyboard use and readout (0020.3). Its look changes: the country is one raised solid piece with a lit upper left edge and a shaded lower right side, its regions or dots are cut into it, and city pins are small brass eyes. It stays SVG at 16 KB at most, and Socotra stays shown.
- **AC-I11**: The logo itself does not change, nor do `LogoMark`, the lockups and the favicon.
- **AC-I12**: Tests (Vitest): no stroke, all points inside the grid, at most one accent, only pointing icons mirror, markup within 1.2 KB, every name used by content has an icon, and the import list of AC-I6.

## Value sourcing

| Action | Value | Source |
|---|---|---|
| Service icon | which | `service.glyph`, else `service.side` |
| Topic icon | which | the topic's key in `gulf-body.tsx`, as today |
| Accent | colour | `--icon-accent` for the door and theme |
| Labels | words | the dictionaries, as today |

## Rationale (short)

The owner rejected line icons twice. Thin outlines also vanish beside bold headings. Solid shapes with one fold read at 16 px, print well, and look cut from the same block as the pictures. Interface icons join the family because a stock set beside custom art is what gives a template away.
