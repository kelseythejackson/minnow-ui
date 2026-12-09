// Reads Minnow's change history for the docs site (docs/information-architecture.plan.md,
// phase 2): released versions from CHANGELOG.md, which `changeset version` writes, and the
// changes not released yet from .changeset/*.md.
//
// A change belongs to every component whose element it names (`<minnow-accordion>`, or
// `minnow-accordion` in code), so a changeset needs no extra markup to show in a component's
// History. Sub-elements count for their component (`minnow-option` is Select's, from its folder).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BUMP_ORDER = ['major', 'minor', 'patch'];

/**
 * Maps every element in custom-elements.json to its component's folder name
 * (`src/components/<name>/…`).
 */
export function tagOwners(manifest) {
  const owners = new Map();
  for (const mod of manifest.modules) {
    const folder = mod.path.match(/^src\/components\/([^/]+)\//)?.[1];
    if (!folder) continue;
    for (const decl of mod.declarations ?? []) {
      if (decl.tagName) owners.set(decl.tagName, folder);
    }
  }
  return owners;
}

/** The components a change's text names, in the order first named. */
export function componentsIn(text, owners) {
  const found = [];
  for (const [, tag] of text.matchAll(/(?<![-\w/.])(minnow-[a-z]+(?:-[a-z]+)*)/g)) {
    const owner = owners.get(tag);
    if (owner && !found.includes(owner)) found.push(owner);
  }
  return found;
}

/**
 * The components a change names by title (`[title, name]` pairs), in the order first named.
 * Longer titles are matched first, so "Multi-Thumb Slider" doesn't also count as Slider.
 */
export function componentsTitled(text, titles) {
  let rest = text.replace(/`[^`\n]*`/g, ' ');
  const found = [];
  for (const [title, name] of [...titles].sort((a, b) => b[0].length - a[0].length)) {
    const pattern = new RegExp(
      `(?<![\\w-])${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`,
      'g',
    );
    let match;
    while ((match = pattern.exec(rest))) {
      found.push([match.index, name]);
      rest =
        rest.slice(0, match.index) +
        ' '.repeat(title.length) +
        rest.slice(match.index + title.length);
    }
  }
  return [...new Set(found.sort((a, b) => a[0] - b[0]).map(([, name]) => name))];
}

/** The date a file was first committed (YYYY-MM-DD), or undefined when it isn't committed. */
function addedOn(root, path) {
  try {
    const out = execFileSync('git', ['log', '--format=%cs', '--diff-filter=A', '--', path], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.trim().split('\n').pop() || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Pending changesets for the `minnow` package, newest first (by the date each was committed;
 * uncommitted ones first of all).
 */
export function pendingChanges(root, owners) {
  const dir = join(root, '.changeset');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((file) => {
      const source = readFileSync(join(dir, file), 'utf8');
      const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!match) throw new Error(`.changeset/${file}: no front matter`);
      const bump = match[1].match(/['"]?minnow['"]?\s*:\s*(major|minor|patch)/)?.[1];
      if (!bump) return undefined;
      const text = match[2].trim();
      return {
        id: file.replace(/\.md$/, ''),
        bump,
        text,
        date: addedOn(root, `.changeset/${file}`),
        components: componentsIn(text, owners),
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b.date ?? '9999').localeCompare(a.date ?? '9999') || a.id.localeCompare(b.id));
}

/**
 * Released versions from CHANGELOG.md, newest first, in the format `changeset version` writes:
 * `## 0.2.0`, then `### Minor Changes` and `- <hash>: <text>` items whose following lines are
 * indented two spaces.
 */
export function releasedChanges(source, owners) {
  const versions = [];
  for (const block of source.split(/^## /m).slice(1)) {
    const version = block.slice(0, block.indexOf('\n')).trim();
    const changes = [];
    for (const section of block.split(/^### /m).slice(1)) {
      const heading = section.slice(0, section.indexOf('\n')).toLowerCase();
      const bump = BUMP_ORDER.find((b) => heading.startsWith(b));
      if (!bump) continue;
      const items = section
        .slice(section.indexOf('\n') + 1)
        .split(/^- /m)
        .slice(1);
      for (const item of items) {
        const text = item
          .replace(/^[0-9a-f]{7,40}: /, '')
          .replace(/^ {2}/gm, '')
          .trim();
        changes.push({ bump, text, components: componentsIn(text, owners) });
      }
    }
    versions.push({ version, changes });
  }
  return versions;
}

/** Released versions from the repository's CHANGELOG.md, or none before the first release. */
export function readReleased(root, owners) {
  const path = join(root, 'CHANGELOG.md');
  return existsSync(path) ? releasedChanges(readFileSync(path, 'utf8'), owners) : [];
}

/** The version a component first appears in, or undefined while it is unreleased. */
export function addedIn(name, released) {
  for (const { version, changes } of [...released].reverse()) {
    if (changes.some((c) => c.components.includes(name))) return version;
  }
  return undefined;
}

/** The first paragraph of a change, for short lists. */
export const firstParagraph = (text) => text.split(/\n\s*\n/)[0].trim();

/**
 * Change types for the changelog page, in the order they are listed. A change's type comes from
 * its text and bump (`changeType`); breaking changes come first so nobody misses them.
 */
export const TYPES = [
  { key: 'breaking', label: 'Breaking', icon: 'warning', more: 'breaking changes' },
  { key: 'added', label: 'Added', icon: 'plus', more: 'additions' },
  { key: 'changed', label: 'Changed', icon: 'arrow-end', more: 'changes' },
  { key: 'fixed', label: 'Fixed', icon: 'check', more: 'fixes' },
  { key: 'deprecated', label: 'Deprecated', icon: 'minus', more: 'deprecations' },
];

const PREFIX = /^\*\*(Breaking|Deprecated):?\*\*:?\s*/i;

/**
 * A change's type: a major bump or a `**Breaking:**` prefix is breaking, a `**Deprecated:**`
 * prefix deprecated, a patch bump fixed, text starting "Add" (or the initial release) added, and
 * any other minor bump changed.
 */
export function changeType({ bump, text }) {
  const prefix = text.match(PREFIX)?.[1]?.toLowerCase();
  if (bump === 'major' || prefix === 'breaking') return 'breaking';
  if (prefix === 'deprecated') return 'deprecated';
  if (bump === 'patch') return 'fixed';
  if (/^(Add|Adds|Added)\b|^Initial release\b/.test(text)) return 'added';
  return 'changed';
}

/**
 * Splits a change into its first sentence (the summary, without a Breaking or Deprecated prefix)
 * and the rest (the details, or '' when there are none). Periods inside code spans don't end it.
 */
export function splitSummary(text) {
  const body = text.replace(PREFIX, '');
  const capitalized = body.charAt(0).toUpperCase() + body.slice(1);
  const para = capitalized.split(/\n\s*\n/)[0];
  // Mask code spans so their periods and spaces don't count.
  const masked = para.replace(/`[^`\n]*`/g, (m) => 'X'.repeat(m.length));
  const end = masked.search(/[.!?](?=["”)]?\s+["“(`*]*[A-Z])|[.!?:](?=["”)]?\s*$)/);
  const cut = end === -1 ? para.length : end + 1 + (masked.slice(end + 1).match(/^["”)]/) ? 1 : 0);
  const summary = para.slice(0, cut).replace(/\s+/g, ' ').trim();
  const details = capitalized.slice(cut).trim();
  return { summary, details };
}

/**
 * The version `changeset version` would write next from the current one and the pending bumps,
 * or undefined when nothing is pending.
 */
export function nextVersion(current, changes) {
  const bump = BUMP_ORDER.find((b) => changes.some((c) => c.bump === b));
  if (!bump) return undefined;
  const [major, minor, patch] = current.split('.').map(Number);
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}
