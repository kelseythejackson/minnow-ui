# Project decisions

Tooling and process decisions for Minnow, recorded 2026-11-09. These add to CLAUDE.md
and do not override it. If a decision here conflicts with CLAUDE.md, CLAUDE.md wins
until both are reconciled.

| # | Area | Decision | Reason |
|---|---|---|---|
| 1 | Package manager | npm | Comes with Node, so contributors and CI need no extra setup. |
| 2 | Build tool | `tsc` compiling to `dist/`, ES modules, with `.d.ts` output | One output file per source file fits per-component entry points and leaves bundling to consumers. |
| 3 | Lint / format | ESLint (flat config) with typescript-eslint and eslint-plugin-lit, plus Prettier | Typed TS rules and Lit template checks, with formatting handled by a separate, standard tool. |
| 4 | Distribution | One `minnow` package; per-component entry points via the `exports` map; importing a component auto-registers its element | One import is enough in plain HTML, with no extra define step for users. |
| 5 | Versioning | Semver, managed with Changesets | Changeset files per PR produce the changelog entries required by CLAUDE.md section 8. |
| 6 | Design tokens | Placeholder values in `src/tokens/tokens.css` across all three tiers | No token source exists yet; components use the token names now and values get replaced later. |
| 7 | Docs site | Astro Starlight, hosted on Netlify | Markdown-first docs with search built in work well with `<name>.docs.md`, and Netlify gives a preview deploy for every PR to support review. |
| 8a | License | MIT | Short, permissive, and the norm for web component libraries. |
| 8b | CI provider | GitHub Actions | Runs the Playwright matrix (Chromium, Firefox, WebKit), lint and type-check, and has a ready-made Changesets release action. |

## Follow-ups

- Choose a real token source (e.g. Figma Variables or DTCG JSON). The placeholder values were
  replaced by the "Ink" palette (black, white, true greys) on 2026-11-28, then by "Loft"
  (green-tinted neutrals, emerald accent) on 2026-12-02, chosen from seven candidates in the
  Minnow UI Figma file (pages "Default style / …", one variable collection each). The Figma
  variables use their own names (`color/field-bg`, `size/control`, …) and include component-level
  values (raised-key shadows, segmented tabs, 40px controls) that `tokens.css` doesn't hold, so
  `tokens.css` remains the source of truth for the global and semantic tiers.
- Since the docs host (Netlify) is separate from CI (GitHub Actions), set up the Netlify site and PR previews.
- ~~Add the `LICENSE` file (MIT) when the repo is scaffolded.~~ Added 2026-12-01.
