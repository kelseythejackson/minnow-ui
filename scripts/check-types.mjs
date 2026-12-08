// Checks the generated framework typings and editor data (docs/framework-types.spec.md, decision
// F). Run after `npm run build` and `npm run build:types`.
//
// - type-tests/<framework>/ compiles against each framework's real types: React, Preact, and
//   Solid with tsc, Vue with vue-tsc, Svelte with svelte-check. Lines marked @ts-expect-error or
//   @vue-expect-error must fail (the compilers report unused markers), and svelte/Bad.svelte must
//   have exactly the errors listed below.
// - The editor data lists every tag, attribute, event, slot, part, and CSS property in
//   custom-elements.json.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = (name) => join(root, 'node_modules', '.bin', name);
let failures = 0;
const report = (name, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `\n${detail}` : ''}`);
};
const run = (cmd, args) => {
  try {
    return {
      ok: true,
      out: execFileSync(cmd, args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    };
  } catch (error) {
    return { ok: false, out: `${error.stdout ?? ''}${error.stderr ?? ''}` };
  }
};

console.log('== framework typings');
for (const fw of ['react', 'preact', 'solid']) {
  const { ok, out } = run(bin('tsc'), ['-p', `type-tests/${fw}`]);
  report(`${fw}: compiles, and every @ts-expect-error line fails`, ok, ok ? '' : out.trim());
}
{
  const { ok, out } = run(bin('vue-tsc'), ['-p', 'type-tests/vue']);
  report('vue: compiles, and every @vue-expect-error line fails', ok, ok ? '' : out.trim());
}
{
  // svelte-check has no expect-error marker: Good.svelte must be clean, Bad.svelte must have
  // exactly these errors (line:column and the start of the message).
  const expected = [
    "5:14 Type '\"several\"' is not assignable to type 'MinnowTreeSelection",
    "6:16 Type 'string' is not assignable to type 'number'",
    "7:47 Property 'nope' does not exist on type 'MinnowOpenEventDetail'",
    "8:39 Type 'boolean' is not assignable to type 'number'",
  ];
  const { out } = run(bin('svelte-check'), [
    '--workspace',
    'type-tests/svelte',
    '--output',
    'machine',
  ]);
  const errors = out
    .split('\n')
    .filter((l) => / ERROR /.test(l))
    .map((l) => {
      const m = l.match(/ERROR "([^"]+)" (\d+:\d+) "(.*)"$/);
      // The machine output escapes quotes inside the message.
      return m ? `${m[1]} ${m[2]} ${m[3].replace(/\\"/g, '"')}` : l;
    });
  const unexpected = errors.filter((e) => !e.startsWith('Bad.svelte '));
  const bad = errors
    .filter((e) => e.startsWith('Bad.svelte '))
    .map((e) => e.slice('Bad.svelte '.length));
  const missing = expected.filter((x) => !bad.some((b) => b.startsWith(x)));
  report(
    'svelte: Good.svelte is clean, Bad.svelte has exactly the expected errors',
    unexpected.length === 0 && missing.length === 0 && bad.length === expected.length,
    [
      ...unexpected.map((e) => `    unexpected: ${e}`),
      ...missing.map((e) => `    missing: ${e}`),
    ].join('\n'),
  );
}

console.log('== editor data');
const manifest = JSON.parse(readFileSync(join(root, 'custom-elements.json'), 'utf8'));
const decls = manifest.modules.flatMap((m) => m.declarations ?? []).filter((d) => d.tagName);
const html = JSON.parse(readFileSync(join(root, 'dist', 'vscode.html-custom-data.json'), 'utf8'));
const css = JSON.parse(readFileSync(join(root, 'dist', 'vscode.css-custom-data.json'), 'utf8'));
const web = JSON.parse(readFileSync(join(root, 'dist', 'web-types.json'), 'utf8'));
const missing = [];
for (const d of decls) {
  const tag = html.tags.find((t) => t.name === d.tagName);
  const el = web.contributions.html.elements.find((e) => e.name === d.tagName);
  if (!tag || !el) {
    missing.push(`${d.tagName}: no entry`);
    continue;
  }
  for (const a of d.attributes ?? []) {
    if (!tag.attributes.some((x) => x.name === a.name))
      missing.push(`${d.tagName} attribute ${a.name} (VS Code)`);
    if (!el.attributes.some((x) => x.name === a.name))
      missing.push(`${d.tagName} attribute ${a.name} (web-types)`);
  }
  for (const e of d.events ?? []) {
    if (!el.events.some((x) => x.name === e.name)) missing.push(`${d.tagName} event ${e.name}`);
  }
  for (const s of d.slots ?? []) {
    if (!el.slots.some((x) => x.name === (s.name || 'default')))
      missing.push(`${d.tagName} slot ${s.name}`);
  }
  for (const p of d.cssParts ?? []) {
    if (!css.pseudoElements.some((x) => x.name === `::part(${p.name})`))
      missing.push(`part ${p.name}`);
  }
  for (const p of d.cssProperties ?? []) {
    if (!css.properties.some((x) => x.name === p.name)) missing.push(`token ${p.name}`);
  }
}
report(
  `every tag, attribute, event, slot, part, and token (${decls.length} elements)`,
  missing.length === 0,
  missing.map((m) => `    missing: ${m}`).join('\n'),
);
// Every deprecation in the manifest reaches the typings (`@deprecated`, which editors strike
// through) and the editor data (web-types' `deprecated`, a "Deprecated." lead in VS Code's).
const typings = readFileSync(join(root, 'dist', 'types', 'elements.d.ts'), 'utf8');
/** The JSDoc right before `"name"` in one element's block of an interface in elements.d.ts. */
const jsdocBefore = (iface, tag, name) => {
  const block = typings.split(`export interface ${iface} {`)[1]?.split('\n}\n')[0] ?? '';
  const element = block.split(`\n  ${JSON.stringify(tag)}: {`)[1]?.split('\n  };')[0] ?? '';
  const at = element.indexOf(`    ${JSON.stringify(name)}`);
  return at < 0 ? '' : (element.slice(0, at).split('*/').slice(-2, -1)[0] ?? '');
};
const notMarked = [];
let deprecations = 0;
for (const d of decls) {
  const tag = html.tags.find((t) => t.name === d.tagName);
  const el = web.contributions.html.elements.find((e) => e.name === d.tagName);
  if (!tag || !el) continue;
  if (d.deprecated) {
    deprecations++;
    const classLine = typings.indexOf(`  ${JSON.stringify(d.tagName)}: ${d.name};`);
    if (!typings.slice(Math.max(0, classLine - 300), classLine).includes('@deprecated'))
      notMarked.push(`${d.tagName} (typings)`);
    if (!el.deprecated) notMarked.push(`${d.tagName} (web-types)`);
    if (!tag.description.value.startsWith('**Deprecated.**'))
      notMarked.push(`${d.tagName} (VS Code)`);
  }
  const fields = (d.members ?? []).filter((m) => m.kind === 'field');
  for (const a of d.attributes ?? []) {
    const field = fields.find((f) => f.name === a.fieldName);
    if (!a.deprecated && !field?.deprecated) continue;
    deprecations++;
    if (!jsdocBefore('MinnowElementAllAttributes', d.tagName, a.name).includes('@deprecated'))
      notMarked.push(`${d.tagName} attribute ${a.name} (typings)`);
    if (!el.attributes.find((x) => x.name === a.name)?.deprecated)
      notMarked.push(`${d.tagName} attribute ${a.name} (web-types)`);
    if (
      !tag.attributes
        .find((x) => x.name === a.name)
        ?.description.value.startsWith('**Deprecated.**')
    )
      notMarked.push(`${d.tagName} attribute ${a.name} (VS Code)`);
  }
  for (const e of d.events ?? []) {
    if (!e.deprecated) continue;
    deprecations++;
    if (!jsdocBefore('MinnowElementEvents', d.tagName, e.name).includes('@deprecated'))
      notMarked.push(`${d.tagName} event ${e.name} (typings)`);
    if (!el.events.find((x) => x.name === e.name)?.deprecated)
      notMarked.push(`${d.tagName} event ${e.name} (web-types)`);
  }
}
report(
  `every deprecated element, attribute, and event is marked (${deprecations} in the manifest)`,
  notMarked.length === 0,
  notMarked.map((m) => `    not marked: ${m}`).join('\n'),
);

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
report('package.json names web-types.json', pkg['web-types'] === './dist/web-types.json');

if (failures > 0) {
  console.error(`check:types: ${failures} check(s) failed`);
  process.exit(1);
}
console.log('check:types: every check passed');
