# Brand Colour Rule

Core UI blues are limited to two colours and two canonical tokens:

- `#0D2650` — Navy / dark blue (`navy`). Used for headings, primary body text, dark surfaces and dark hover states.
- `#52B1E8` — Brand blue (`brand`). Used for eyebrows, links, active cards, primary actions, highlights, focus borders, the Pickleball Demo Tour comparison column, data-flow lines and active map countries.

There are no other core blue tokens or aliases. Use `brand` for every brand-blue accent and `navy` for dark blue; do not introduce another blue hex.

On Display P3 screens, the canonical tokens are redeclared in `color(display-p3 …)` so the rendered screen/picker values stay numerically equal to `#0D2650` and `#52B1E8` instead of shifting to P3 equivalents such as `#6BAFE3`. On sRGB screens the canonical sRGB hex values are used.

Allowed exceptions:

- Neutral greys and cool grey backgrounds/borders.
- Muted blue-grey tones used for secondary text and the international network map (including map patterns, legends, outlines and inactive states).
- Social/brand accent colours: `#285AEB` (Instagram gradient blue) and `#25F4EE` (TikTok cyan-blue).


## Yellow Rule

The only yellow on the platform, on both public pages and dashboards, is:

- `#EBED00` — Brand yellow (`ball`).

Buttons, highlights, pulses, comparison accents, badges, warning borders and status surfaces must use `#EBED00`. Translucent tints and shadows may be derived from `#EBED00` with opacity. No other yellow hex or amber/yellow utility shade is allowed.


## Grey Rule

Only two core neutral greys are used across public pages and dashboards:

- `#F1F5F9` — Surface / background grey (`ice`). Used for alternating page sections, subtle UI backdrops, table/column surfaces, hover surfaces, status surfaces, image/panel placeholders, and pale card fills.
- `#E2E8F0` — Border / divider grey (`line`). Used for hairline card borders, section dividers, table rules, input outlines, and separator lines.

Do not use opacity variants of these greys for surfaces or borders, and do not introduce other grey surface/border values. `white` remains the default page/card background. Muted text (`#5B6675`) and muted map blue-greys remain separate semantic colours and are not surface/border greys.
