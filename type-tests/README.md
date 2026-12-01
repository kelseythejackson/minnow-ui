# Framework type tests

Usage files that `npm run check:types` (`scripts/check-types.mjs`) compiles against each
framework's real types, after `npm run build:types`. Each `good` file must compile; each line
marked `@ts-expect-error` (`@vue-expect-error` in Vue) must fail, and `svelte/Bad.svelte` must have
exactly the errors the script expects. Spec: `docs/framework-types.spec.md`.
