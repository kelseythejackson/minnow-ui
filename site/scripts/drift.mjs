// Drift checks between the docs site's hand-written metadata (site/src/data/components.mjs) and
// the sources it summarizes. The sync runs them with validateMeta(), so the docs build fails when
// they disagree.
//
// - Keys: every key a Keyboard row names must appear in the spec's "## Keyboard" section.
// - Semantics: every ARIA role and aria-* attribute a Semantics row names must appear in the
//   spec's "## Roles, states, and properties" section.
// - Relations: a component that imports another component's module at run time declares it as
//   `composes` or `extends`, and every declared `composes` / `extends` has code behind it (a
//   direct import, or an internal module the two share that few others use).
//
// The site rows stay hand-written: they're short summaries of what was built, where the spec
// tables are Stage 1 research, partly prose, and amended by later stages. Only the direction that
// matters is checked: the site may leave out what the spec lists, but may not claim what it
// doesn't (docs/information-architecture.plan.md, Phase 3).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const KEY =
  /\b(Page ?Up|Page ?Down|Tab|Enter|Return|Space(?:bar)?|Esc(?:ape)?|Home|End|Up|Down|Left|Right|F\d+|Delete|Backspace|A[-–]Z|printable|type-?ahead|arrow keys)\b|(\*)/gi;

function keyName(raw) {
  const k = raw.toLowerCase().replace(/\s/g, '');
  if (k === 'return') return ['enter'];
  if (k.startsWith('esc')) return ['escape'];
  if (k.startsWith('space')) return ['space'];
  if (k === 'arrowkeys') return ['up', 'down', 'left', 'right'];
  if (/^a[-–]z$|printable|type/.test(k)) return ['characters'];
  return [k];
}

const keysIn = (text) => new Set([...text.matchAll(KEY)].flatMap((m) => keyName(m[1] ?? m[2])));

// ARIA 1.2 roles a component might name; abstract roles are left out.
const ROLES = `alert alertdialog application article banner blockquote button caption cell checkbox
  code columnheader combobox complementary contentinfo definition deletion dialog document emphasis
  feed figure form generic grid gridcell group heading img insertion link list listbox listitem log
  main marquee math menu menubar menuitem menuitemcheckbox menuitemradio meter navigation none note
  option paragraph presentation progressbar radio radiogroup region row rowgroup rowheader scrollbar
  search searchbox separator slider spinbutton status strong subscript superscript switch tab table
  tablist tabpanel term textbox time timer toolbar tooltip tree treegrid treeitem`.split(/\s+/);

// The role words in a Semantics row. "group", "list", "link", "img", "time", and the other common
// words count only in the Role rows, where they name a role; elsewhere they're plain English.
const PLAIN = new Set([
  'tree',
  'group',
  'list',
  'link',
  'img',
  'time',
  'none',
  'term',
  'code',
  'form',
  'main',
  'search',
  'note',
  'document',
  'figure',
  'heading',
  'option',
  'row',
  'cell',
  'region',
  'separator',
  'status',
  'table',
  'tab',
  'menu',
  'button',
  'alert',
  'dialog',
  'article',
]);

function rolesIn(label, text) {
  // In a Role row, only the words before the first comma, semicolon, or parenthesis name roles
  // ("None; its text becomes part of the button, heading, or cell it's in").
  const roleRow = /^roles?$/i.test(label);
  const head = roleRow ? text.split(/[,;(]/)[0] : text;
  const words = new Set(head.toLowerCase().match(/[a-z]+/g) ?? []);
  return ROLES.filter((r) => words.has(r) && (roleRow || !PLAIN.has(r)));
}

const ariaIn = (text) => new Set(text.match(/\baria-[a-z]+/g) ?? []);

// A spec names an ARIA attribute as `aria-orientation`, as its reflected property
// (`ariaActiveDescendantElement`), or as a row of its states table (`| Orientation |`).
function specNamesAria(spec, attribute) {
  const bare = attribute.slice('aria-'.length);
  return (
    spec.includes(attribute) ||
    spec
      .toLowerCase()
      .replace(/[^a-z|\n]/g, '')
      .includes(`aria${bare}`) ||
    new RegExp(`^\\|\\s*${bare}\\b`, 'im').test(spec)
  );
}

function section(md, heading) {
  const start = md.search(new RegExp(`^## ${heading}`, 'm'));
  if (start < 0) return null;
  const rest = md.slice(start).replace(/^.*\n/, '');
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
}

// Modules of one component that others share as their own sub-elements (CLAUDE.md section 2,
// naming exceptions): importing them isn't building on the component that holds them.
const SHARED_ELEMENTS = new Set([
  'select/option',
  'listbox/option-group',
  'menu-button/menu-item',
  'menu-button/menu-group',
  'menubar/menu',
]);

// An internal module shared by this many components or more is plumbing, not a sign that one
// builds on the other.
const COMMON_INTERNAL = 8;

function sourceImports(root) {
  const dir = join(root, 'src/components');
  const result = new Map();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const components = new Set();
    const internals = new Set();
    for (const file of readdirSync(join(dir, entry.name))) {
      if (!file.endsWith('.ts') || file.endsWith('.test.ts')) continue;
      const src = readFileSync(join(dir, entry.name, file), 'utf8');
      for (const m of src.matchAll(
        /^import\s+(type\s+)?[^;]*?'\.\.\/([a-z-]+)\/([a-z-]+)\.js';/gm,
      )) {
        if (m[1] || m[2] === entry.name || SHARED_ELEMENTS.has(`${m[2]}/${m[3]}`)) continue;
        components.add(m[2]);
      }
      for (const m of src.matchAll(/'\.\.\/\.\.\/internal\/([a-z-.]+)\.js'/g)) internals.add(m[1]);
    }
    result.set(entry.name, { components, internals });
  }
  return result;
}

/**
 * Returns the drift problems as strings, one per mismatch.
 * @param {Array<{name: string, keys?: Array<[string[], string]>, semantics?: Array<[string, string]>, related?: Array<{name: string, rel: string}>}>} components
 * @param {string} root the repository root
 */
export function checkDrift(components, root) {
  const problems = [];
  const imports = sourceImports(root);
  const internalUse = new Map();
  for (const { internals } of imports.values())
    for (const m of internals) internalUse.set(m, (internalUse.get(m) ?? 0) + 1);

  for (const c of components) {
    const specPath = join(root, 'src/components', c.name, `${c.name}.spec.md`);
    const at = `${c.name}.spec.md`;
    if (!existsSync(specPath)) {
      problems.push(`${c.name}: no spec at src/components/${c.name}/${c.name}.spec.md`);
      continue;
    }
    const md = readFileSync(specPath, 'utf8');

    const keyboard = section(md, 'Keyboard');
    if (keyboard === null) problems.push(`${at}: no "## Keyboard" section`);
    else {
      const specKeys = keysIn(keyboard);
      for (const [names, what] of c.keys ?? []) {
        const missing = [...keysIn(names.join(' '))].filter((k) => !specKeys.has(k));
        if (missing.length)
          problems.push(
            `${c.name}: keys row "${names.join(', ')}: ${what}" names ${missing.join(', ')}, which ${at}'s Keyboard section doesn't`,
          );
      }
    }

    const roles = section(md, 'Roles, states, and properties');
    if (roles === null) problems.push(`${at}: no "## Roles, states, and properties" section`);
    else {
      const lower = roles.toLowerCase();
      for (const [label, text] of c.semantics ?? []) {
        const missingRoles = rolesIn(label, text).filter(
          (r) => !new RegExp(`\\b${r}\\b`).test(lower),
        );
        const missingAria = [...ariaIn(text)].filter((a) => !specNamesAria(roles, a));
        const missing = [...missingRoles, ...missingAria];
        if (missing.length)
          problems.push(
            `${c.name}: semantics row "${label}" names ${missing.join(', ')}, which ${at}'s Roles section doesn't`,
          );
      }
    }

    const own = imports.get(c.name);
    if (!own) continue;
    const declared = new Set(
      (c.related ?? [])
        .filter((r) => r.rel === 'composes' || r.rel === 'extends')
        .map((r) => r.name),
    );
    for (const target of own.components)
      if (!declared.has(target))
        problems.push(
          `${c.name}: imports ${target}'s code but doesn't list it as composes or extends in related`,
        );
    for (const target of declared) {
      if (own.components.has(target)) continue;
      const theirs = imports.get(target)?.internals ?? new Set();
      const shared = [...own.internals].filter(
        (m) => theirs.has(m) && internalUse.get(m) < COMMON_INTERNAL,
      );
      if (!shared.length)
        problems.push(
          `${c.name}: says it builds on ${target}, but neither imports the other nor shares an internal module few others use`,
        );
    }
  }
  return problems;
}
