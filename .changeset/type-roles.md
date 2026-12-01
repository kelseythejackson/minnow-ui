---
'minnow': minor
---

Add a type scale of 13 roles: `display-lg`, `display-md`, `headline-lg`, `headline-md`,
`headline-sm`, `title-md`, `title-sm`, `body-lg`, `body-md`, `body-sm`, `label-md`, `label-sm`, and
`caption`. Each role has four tokens (`--minnow-type-<role>-font-size`, `-line-height`,
`-font-weight`, `-letter-spacing`) and a utility class, `mn-type--<role>`, with `@sm`, `@md`,
`@lg`, and `@xl` variants. Display and headline sizes are fluid between 40em and 80em wide and
still grow with browser zoom. New global steps: font sizes 22, 28, 36, 40, and 48, four fluid
sizes, and line heights 1.1, 1.25, 1.3, and 1.4. Components are unchanged.
