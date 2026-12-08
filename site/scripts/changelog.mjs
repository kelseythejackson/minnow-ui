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

const BUMPS = { major: 'Breaking changes', minor: 'New features', patch: 'Fixes' };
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

/**
 * Makes changeset markdown safe inside MDX: outside code spans and fences, `<`, `{`, and `}`
 * would start JSX, so they become entities.
 */
export function mdxSafe(markdown) {
  return markdown
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) =>
      i % 2 ? part : part.replace(/</g, '&lt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;'),
    )
    .join('');
}

/** The first paragraph of a change, for short lists. */
export const firstParagraph = (text) => text.split(/\n\s*\n/)[0].trim();

/** Changes grouped by bump, as `[heading, changes]`, breaking changes first. */
export function byBump(changes) {
  return BUMP_ORDER.map((b) => [BUMPS[b], changes.filter((c) => c.bump === b)]).filter(
    ([, list]) => list.length,
  );
}
