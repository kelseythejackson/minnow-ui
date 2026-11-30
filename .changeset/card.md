---
'minnow': minor
---

Add `<minnow-card>`: a plain content container that groups a heading, an optional image, a
description, and actions. You write the heading and link with their native semantics; Card keeps
the heading first in reading order, shows the image at the top, lines actions up at the bottom,
and themes everything with `--minnow-card-*` tokens and parts. There is no WAI-ARIA APG card
pattern, so Card adds no keyboard behavior of its own. The optional `article` attribute gives the
card the `article` role, named by its heading. A console warning, once per page, reports a card
with no heading. Whole-card clicks are a documented CSS recipe on the heading link, not a
feature. Adds the `minnow/card` export.
