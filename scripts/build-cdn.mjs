// Builds the no-build (CDN) files into dist/cdn/, from the compiled ESM in dist/ (run
// `npm run build` first). Everything is bundled with Lit, so a page needs no import map:
//
//   dist/cdn/minnow.js              every element, one file
//   dist/cdn/components/**.js       one module per element file, sharing dist/cdn/chunks/
//   dist/cdn/autoloader.js          loads each element's module the first time its tag appears
//   dist/cdn/localize.js            registerTranslation(), sharing the elements' registry
//   dist/cdn/tokens.css, layout.css, style.css
//
// The autoloader's tag map comes from custom-elements.json (`npm run docs:manifest`).

import { build, transform } from 'esbuild';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(dist, 'cdn');

if (!existsSync(join(dist, 'index.js'))) {
  throw new Error('dist/index.js is missing: run `npm run build` first');
}

const manifest = JSON.parse(readFileSync(join(root, 'custom-elements.json'), 'utf8'));

/** Each tag and the compiled module that defines it (dist-relative, `.js`). */
const tagModules = {};
for (const mod of manifest.modules) {
  for (const decl of mod.declarations ?? []) {
    if (!decl.tagName) continue;
    const compiled = mod.path.replace(/^src\//, '').replace(/\.ts$/, '.js');
    if (!existsSync(join(dist, compiled))) {
      throw new Error(`${decl.tagName}: ${compiled} is missing from dist/`);
    }
    tagModules[decl.tagName] = compiled;
  }
}
const entryFiles = [...new Set(Object.values(tagModules))].sort();

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const shared = {
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2022',
  legalComments: 'none',
  logLevel: 'warning',
};

// 1. Everything in one file.
await build({ ...shared, entryPoints: [join(dist, 'index.js')], outfile: join(out, 'minnow.js') });

// 2. One module per element file; Lit and the shared internals go into chunks.
await build({
  ...shared,
  // The element modules, and localize.js (registerTranslation) for pages using the autoloader.
  entryPoints: {
    ...Object.fromEntries(entryFiles.map((file) => [file.replace(/\.js$/, ''), join(dist, file)])),
    localize: join(dist, 'localize.js'),
  },
  outdir: out,
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
});

// 3. The autoloader, with the tag map from the manifest.
const tagMap = Object.fromEntries(
  Object.entries(tagModules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tag, file]) => [tag, `./${file}`]),
);
const autoloader = `// Minnow autoloader: imports each minnow-* element's module the first time its tag is in the
// document, from the folder this file is served from. Elements in shadow roots or added by
// frameworks before this runs are found by discover(root).
const MODULES = ${JSON.stringify(tagMap)};
const pending = new Map();

function load(tag) {
  const path = MODULES[tag];
  if (!path || customElements.get(tag)) return Promise.resolve();
  if (!pending.has(path)) {
    pending.set(
      path,
      import(new URL(path, import.meta.url).href).catch((error) => {
        pending.delete(path);
        console.error(\`Minnow autoloader: couldn't load <\${tag}> from \${path}\`, error);
      }),
    );
  }
  return pending.get(path);
}

/** Loads every Minnow element not yet defined in root (and root itself). Resolves when they are. */
export function discover(root = document) {
  const found = [];
  if (root instanceof Element && root.localName in MODULES) found.push(root.localName);
  for (const el of root.querySelectorAll?.(':not(:defined)') ?? []) {
    if (el.localName in MODULES) found.push(el.localName);
  }
  return Promise.all([...new Set(found)].map(load));
}

new MutationObserver((records) => {
  for (const record of records) {
    for (const node of record.addedNodes) if (node instanceof Element) discover(node);
  }
}).observe(document.documentElement, { childList: true, subtree: true });

/** Resolves once every Minnow element in the document at load time is defined. */
export const ready = discover(document);
`;
const minified = await transform(autoloader, { minify: true, format: 'esm', target: 'es2022' });
writeFileSync(join(out, 'autoloader.js'), minified.code);

// 4. Styles.
copyFileSync(join(root, 'src', 'tokens', 'tokens.css'), join(out, 'tokens.css'));
copyFileSync(join(root, 'src', 'utilities', 'layout.css'), join(out, 'layout.css'));
copyFileSync(join(root, 'src', 'utilities', 'style.css'), join(out, 'style.css'));

// 5. Sizes, and a check that nothing still imports a bare specifier (everything is bundled).
const report = [];
const check = (file) => {
  const code = readFileSync(file, 'utf8');
  // Import statements start a statement (`import …from"x"`, `import"x"`); dynamic imports are
  // `import("x")`. A property named "from" (Lit's decorators have one) isn't an import.
  const statement = /(?:^|[;}\n])\s*import\s*(?:[\w$*{][^;]*?\bfrom\s*)?["'](?![./])/;
  const dynamic = /\bimport\(\s*["'](?![./])/;
  if (statement.test(code) || dynamic.test(code)) {
    throw new Error(`${relative(root, file)} still imports a bare module specifier`);
  }
  return code;
};
for (const file of ['minnow.js', 'autoloader.js']) {
  const code = check(join(out, file));
  report.push(
    `${file}: ${(statSync(join(out, file)).size / 1024).toFixed(1)} KB, ${(gzipSync(code).length / 1024).toFixed(1)} KB gzipped`,
  );
}
for (const file of entryFiles) check(join(out, file));
console.log(
  `build:cdn: ${Object.keys(tagModules).length} elements in ${entryFiles.length} modules\n  ${report.join('\n  ')}`,
);
