# Minnow

Accessible, platform-agnostic web components built with [Lit](https://lit.dev). Each component
follows a [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/), keeps native HTML
semantics wherever a native element exists, and targets WCAG 2.2 AA. They are standard custom
elements, so they work in plain HTML and in any framework.

| Component  | Element               | Import              |
| ---------- | --------------------- | ------------------- |
| Button     | `<minnow-button>`     | `minnow/button`     |
| Checkbox   | `<minnow-checkbox>`   | `minnow/checkbox`   |
| Switch     | `<minnow-switch>`     | `minnow/switch`     |
| Disclosure | `<minnow-disclosure>` | `minnow/disclosure` |

## Install

```sh
npm install minnow
```

Minnow's only runtime dependency is Lit, which npm installs with it.

## Use in plain HTML

No build step is needed. An [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap)
tells the browser where Lit and Minnow are. Serve your project folder (the one containing
`node_modules`) with any static server, for example `npx http-server` or
`python3 -m http.server`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Minnow in plain HTML</title>
    <link rel="stylesheet" href="/node_modules/minnow/src/tokens/tokens.css" />
    <script type="importmap">
      {
        "imports": {
          "lit": "/node_modules/lit/index.js",
          "lit/": "/node_modules/lit/",
          "lit-html": "/node_modules/lit-html/lit-html.js",
          "lit-html/": "/node_modules/lit-html/",
          "lit-element/": "/node_modules/lit-element/",
          "@lit/reactive-element": "/node_modules/@lit/reactive-element/reactive-element.js",
          "@lit/reactive-element/": "/node_modules/@lit/reactive-element/",
          "minnow": "/node_modules/minnow/dist/index.js",
          "minnow/button": "/node_modules/minnow/dist/components/button/button.js",
          "minnow/checkbox": "/node_modules/minnow/dist/components/checkbox/checkbox.js",
          "minnow/switch": "/node_modules/minnow/dist/components/switch/switch.js",
          "minnow/disclosure": "/node_modules/minnow/dist/components/disclosure/disclosure.js"
        }
      }
    </script>
    <script type="module">
      import 'minnow'; // registers every Minnow element
    </script>
  </head>
  <body>
    <main>
      <h1>Minnow in plain HTML</h1>
      <form>
        <minnow-input name="name" label="Name"></minnow-input>
        <minnow-button type="submit">Save</minnow-button>
      </form>
    </main>
  </body>
</html>
```

`tokens.css` provides the default colors, spacing, and focus ring. Components still work
without it, but have no default styling.

## Use with a bundler

With Vite, Rollup, webpack, esbuild, or any bundler that understands package `exports`:

```js
// Register every component:
import 'minnow';

// Or register only what you use:
import 'minnow/button';

// Types are included:
import type { MinnowButton } from 'minnow';
```

Include the tokens once in your CSS, for example `@import 'minnow/tokens.css';`, or set your
own values for the same custom properties.

Importing a component module registers its element, so these modules are listed in
`sideEffects` and bundlers keep them.

## Package contents

- `dist/`: ES modules and TypeScript declarations.
- `src/tokens/tokens.css`: design tokens (`minnow/tokens.css`).
- `custom-elements.json`: the [Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest),
  referenced by the `customElements` field for editors and documentation tools.

## Documentation

The documentation site has usage, live examples, and the full API for every component:
**<docs-url>** <!-- TODO: replace with the hosted docs URL once the Netlify site exists. -->

In the repository, the same site runs locally with `npm run docs:dev`, and the guides are in
[`docs/`](docs/): [Theming](docs/theming.md) and
[Shadow DOM and accessibility](docs/shadow-dom-a11y.md).

## Browser support

The last two versions of Chrome, Edge, Firefox, and Safari (macOS and iOS). No polyfills.

## License

MIT. See [`LICENSE`](./LICENSE).
