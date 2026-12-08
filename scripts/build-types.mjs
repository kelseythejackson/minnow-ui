// Generates the framework typings and editor data from custom-elements.json
// (docs/framework-types.spec.md, decisions A, D, E). Run after `npm run docs:manifest`; nothing
// here needs the compiled code, but the typings import its declarations (`dist/index.d.ts`).
//
//   dist/types/elements.d.ts     per-element tables: properties, attributes, events, classes
//   dist/types/react.d.ts        React 19 JSX        (import type {} from 'minnow/react')
//   dist/types/preact.d.ts       Preact JSX          (minnow/preact)
//   dist/types/solid.d.ts        Solid 2 JSX         (minnow/solid)
//   dist/types/vue.d.ts          Vue 3 templates     (minnow/vue)
//   dist/types/svelte.d.ts       Svelte 5 templates  (minnow/svelte)
//   dist/vscode.html-custom-data.json, dist/vscode.css-custom-data.json, dist/web-types.json
//
// Deprecation: `@deprecated` in JSDoc puts `deprecated` on the manifest's class, field,
// attribute, or event (the analyzer reads the tag). It becomes `@deprecated` in the typings,
// which editors strike through, `deprecated: true` in web-types, and a "Deprecated." lead in
// the VS Code descriptions, which have no field for it (docs/information-architecture.plan.md,
// phase 2).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(dist, 'types');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(root, 'custom-elements.json'), 'utf8'));

// The package's own declarations, read once: what `src/index.ts` exports decides which names
// the typings import, and string-literal aliases list their values (literalValues, below).
const program = ts.createProgram([join(root, 'src', 'index.ts')], {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  experimentalDecorators: true,
  useDefineForClassFields: false,
  strict: true,
  noEmit: true,
  skipLibCheck: true,
});
const checker = program.getTypeChecker();
const entry = program.getSourceFile(join(root, 'src', 'index.ts'));
const moduleSymbol = entry && checker.getSymbolAtLocation(entry);
if (!moduleSymbol) throw new Error('build-types: src/index.ts has no exports');
const indexExports = checker.getExportsOfModule(moduleSymbol);
const exportedNames = new Set(indexExports.map((s) => s.name));

/**
 * True when `name` is a type TypeScript's own libraries declare globally (`HTMLElement`,
 * `ReferrerPolicy`, `Partial`): the typings name it without an import.
 */
const isLibType = (name) => {
  const symbol = checker.resolveName(name, undefined, ts.SymbolFlags.Type, false);
  return Boolean(
    symbol?.declarations?.length &&
    symbol.declarations.every((d) => program.isSourceFileDefaultLibrary(d.getSourceFile())),
  );
};

const elements = manifest.modules
  .flatMap((m) => m.declarations ?? [])
  .filter((d) => d.tagName)
  .sort((a, b) => a.tagName.localeCompare(b.tagName))
  .map((d) => {
    const fields = (d.members ?? []).filter(
      (m) => m.kind === 'field' && !m.static && !m.privacy && !m.readonly && m.type?.text,
    );
    const attributes = (d.attributes ?? []).filter((a) => a.name);
    const fieldFor = (a) => fields.find((f) => f.name === a.fieldName);
    const attrFor = (f) => attributes.find((a) => a.fieldName === f.name);
    return {
      tag: d.tagName,
      className: d.name,
      description: d.summary || d.description || '',
      deprecated: d.deprecated,
      // Writable public properties, by property name (frameworks set these as properties).
      props: fields.map((f) => ({
        name: f.name,
        type: f.type.text,
        description:
          f.description ?? attributes.find((a) => a.fieldName === f.name)?.description ?? '',
        deprecated: f.deprecated ?? attrFor(f)?.deprecated,
      })),
      // Attributes whose names differ from their property (kebab-case), for markup-style use.
      attrs: attributes
        .filter((a) => !fields.some((f) => f.name === a.name))
        .map((a) => ({
          name: a.name,
          type: a.type?.text ?? 'string',
          description: a.description ?? '',
          deprecated: a.deprecated ?? fieldFor(a)?.deprecated,
        })),
      allAttrs: attributes.map((a) => ({
        name: a.name,
        type: a.type?.text ?? 'string',
        description: a.description ?? '',
        deprecated: a.deprecated ?? fieldFor(a)?.deprecated,
      })),
      events: (d.events ?? [])
        .filter((e) => e.name)
        .map((e) => ({
          name: e.name,
          type: e.type?.text ?? 'Event',
          description: e.description ?? '',
          deprecated: e.deprecated,
        })),
      slots: d.slots ?? [],
      parts: d.cssParts ?? [],
      cssProps: d.cssProperties ?? [],
    };
  });

// Every name a type text uses: imported when the package exports it, left as is when it is a
// global type from TypeScript's libraries, and an error otherwise (a type the manifest names but
// the package doesn't export would break every framework's typings).
const imported = new Set(elements.map((e) => e.className));
for (const e of elements) {
  for (const x of [...e.props, ...e.attrs, ...e.events]) {
    for (const id of x.type.match(/\b[A-Z][A-Za-z0-9]+/g) ?? []) {
      if (exportedNames.has(id)) imported.add(id);
      else if (!isLibType(id)) {
        throw new Error(
          `build-types: ${e.tag}'s ${x.name} uses the type ${id}, which src/index.ts doesn't export and isn't a built-in type`,
        );
      }
    }
  }
}

const quote = (s) => JSON.stringify(s);
const clean = (text) =>
  String(text ?? '')
    .replace(/\*\//g, '*\\/')
    .replace(/\s+/g, ' ')
    .trim();
/**
 * A JSDoc comment. `deprecated` is the manifest's value: `"true"` for a bare `@deprecated`, else
 * its message.
 */
const doc = (text, indent, deprecated) => {
  const t = clean(text);
  if (!deprecated) return t ? `${indent}/** ${t} */\n` : '';
  const message = deprecated === 'true' || deprecated === true ? '' : ` ${clean(deprecated)}`;
  return `${indent}/**\n${t ? `${indent} * ${t}\n` : ''}${indent} * @deprecated${message}\n${indent} */\n`;
};
const byTag = new Map(elements.map((e) => [e.tag, e]));
/** The JSDoc for a tag's entry in a framework's element list: its description and deprecation. */
const tagDoc = (tag, indent) => doc(byTag.get(tag).description, indent, byTag.get(tag).deprecated);
/** An editor description that leads with the deprecation, for formats with no field for it. */
const withDeprecation = (description, deprecated) =>
  deprecated
    ? `**Deprecated.**${deprecated === 'true' || deprecated === true ? '' : ` ${deprecated}`}${description ? `\n\n${description}` : ''}`
    : description;
const optionalType = (t) => t.replace(/\s*\|\s*undefined\b/g, '') || 'unknown';

let tables = `// Generated by scripts/build-types.mjs from custom-elements.json. Do not edit.
import type {
${[...imported]
  .sort()
  .map((id) => `  ${id},`)
  .join('\n')}
} from '../index.js';

/** Each element's class. */
export interface MinnowElementClasses {
${elements.map((e) => `${doc('', '  ', e.deprecated)}  ${quote(e.tag)}: ${e.className};`).join('\n')}
}

/** Each element's writable public properties (frameworks set these as properties). */
export interface MinnowElementProperties {
${elements
  .map(
    (e) =>
      `  ${quote(e.tag)}: {\n${e.props.map((p) => `${doc(p.description, '    ', p.deprecated)}    ${quote(p.name)}?: ${optionalType(p.type)};`).join('\n')}\n  };`,
  )
  .join('\n')}
}

/** Each element's attributes whose names differ from their property (kebab-case). */
export interface MinnowElementAttributes {
${elements
  .map(
    (e) =>
      `  ${quote(e.tag)}: {\n${e.attrs.map((a) => `${doc(a.description, '    ', a.deprecated)}    ${quote(a.name)}?: ${optionalType(a.type)};`).join('\n')}\n  };`,
  )
  .join('\n')}
}

/** Each element's attributes, by attribute name (for frameworks that set attributes, as Solid does). */
export interface MinnowElementAllAttributes {
${elements
  .map(
    (e) =>
      `  ${quote(e.tag)}: {\n${e.allAttrs.map((a) => `${doc(a.description, '    ', a.deprecated)}    ${quote(a.name)}?: ${optionalType(a.type)};`).join('\n')}\n  };`,
  )
  .join('\n')}
}

/** Each element's events, by name, with the event's type. */
export interface MinnowElementEvents {
${elements
  .map(
    (e) =>
      `  ${quote(e.tag)}: {\n${e.events.map((ev) => `${doc(ev.description, '    ', ev.deprecated)}    ${quote(ev.name)}: ${ev.type};`).join('\n')}\n  };`,
  )
  .join('\n')}
}

export type MinnowTagName = keyof MinnowElementClasses;
`;

/** One framework file: imports, helper types, and the module augmentation listing every tag. */
const framework = (header, helpers, augmentation) =>
  `// Generated by scripts/build-types.mjs from custom-elements.json. Do not edit.
${header}
import type {
  MinnowElementAllAttributes,
  MinnowElementAttributes,
  MinnowElementClasses,
  MinnowElementEvents,
  MinnowElementProperties,
  MinnowTagName,
} from './elements.js';

${helpers}

${augmentation(elements.map((e) => e.tag))}

export {};
`;

const SHARED = `type Own<T extends MinnowTagName> = MinnowElementProperties[T] & MinnowElementAttributes[T];`;

const files = {
  'elements.d.ts': tables,
  'react.d.ts': framework(
    `// React 19: props set as properties where the element has them, and \`on\` + an event's
// name (\`onminnow-open\`) adds a listener for it. Opt in: import type {} from 'minnow/react'.
import type * as React from 'react';`,
    `${SHARED}
/** \`on\` + the event name, as written (React 19 adds a listener for it). */
type Handlers<T extends MinnowTagName> = {
  [K in keyof MinnowElementEvents[T] as \`on\${K & string}\`]?: (event: MinnowElementEvents[T][K]) => void;
};
type ReactProps<T extends MinnowTagName> = Omit<
  React.HTMLAttributes<MinnowElementClasses[T]>,
  keyof Own<T>
> &
  React.RefAttributes<MinnowElementClasses[T]> &
  Own<T> &
  Handlers<T>;`,
    (tags) => `declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
${tags.map((t) => `${tagDoc(t, '      ')}      ${quote(t)}: ReactProps<${quote(t)}>;`).join('\n')}
    }
  }
}`,
  ),
  'preact.d.ts': framework(
    `// Preact: \`on\` + an event's name (\`onminnow-open\`) adds a listener for it.
// Opt in: import type {} from 'minnow/preact'.
import type { HTMLAttributes } from 'preact';`,
    `${SHARED}
type Handlers<T extends MinnowTagName> = {
  [K in keyof MinnowElementEvents[T] as \`on\${K & string}\`]?: (event: MinnowElementEvents[T][K]) => void;
};
type PreactProps<T extends MinnowTagName> = Omit<
  HTMLAttributes<MinnowElementClasses[T]>,
  keyof Own<T>
> &
  Own<T> &
  Handlers<T>;`,
    (tags) => `declare module 'preact' {
  namespace JSX {
    interface IntrinsicElements {
${tags.map((t) => `${tagDoc(t, '      ')}      ${quote(t)}: PreactProps<${quote(t)}>;`).join('\n')}
    }
  }
}`,
  ),
  'solid.d.ts': framework(
    `// Solid 2 (@solidjs/web): plain props are set as attributes, \`prop:name\` sets a property, and
// \`on\` + an upper-case letter adds a listener for the rest of the name, lower-cased
// (\`onMinnow-open\` listens for \`minnow-open\`). Opt in: import type {} from 'minnow/solid'.
import type { JSX } from '@solidjs/web/jsx-runtime';`,
    `/** Attributes by attribute name, and writable properties as \`prop:name\`. */
type Own<T extends MinnowTagName> = MinnowElementAllAttributes[T] & {
  [K in keyof MinnowElementProperties[T] as \`prop:\${K & string}\`]?: MinnowElementProperties[T][K];
};
/** Events other than input and change (Solid's own onInput and onChange cover those). */
type Handlers<T extends MinnowTagName> = {
  [K in Exclude<keyof MinnowElementEvents[T], 'input' | 'change'> as \`on\${Capitalize<K & string>}\`]?: (
    event: MinnowElementEvents[T][K],
  ) => void;
};
type SolidProps<T extends MinnowTagName> = Omit<
  JSX.HTMLAttributes<MinnowElementClasses[T]>,
  keyof Own<T> | keyof Handlers<T>
> &
  Own<T> &
  Handlers<T>;`,
    (tags) => `declare module '@solidjs/web/jsx-runtime' {
  namespace JSX {
    interface IntrinsicElements {
${tags.map((t) => `${tagDoc(t, '      ')}      ${quote(t)}: SolidProps<${quote(t)}>;`).join('\n')}
    }
  }
}`,
  ),
  'vue.d.ts': framework(
    `// Vue 3: \`@minnow-open\` compiles to an \`onMinnowOpen\` prop, which listens for \`minnow-open\`.
// Opt in: import type {} from 'minnow/vue', and tell the compiler the minnow- tags are custom
// elements (compilerOptions.isCustomElement).
import type { HTMLAttributes, ReservedProps } from 'vue';`,
    `${SHARED}
type Camelize<S extends string> = S extends \`\${infer H}-\${infer R}\` ? \`\${H}\${Capitalize<Camelize<R>>}\` : S;
type Handlers<T extends MinnowTagName> = {
  [K in keyof MinnowElementEvents[T] as \`on\${Capitalize<Camelize<K & string>>}\`]?: (
    event: MinnowElementEvents[T][K],
  ) => void;
};
type VueElement<T extends MinnowTagName> = new () => MinnowElementClasses[T] & {
  $props: Omit<HTMLAttributes, keyof Own<T>> & ReservedProps & Own<T> & Handlers<T>;
};`,
    (tags) => `declare module 'vue' {
  interface GlobalComponents {
${tags.map((t) => `${tagDoc(t, '    ')}    ${quote(t)}: VueElement<${quote(t)}>;`).join('\n')}
  }
}`,
  ),
  'svelte.d.ts': framework(
    `// Svelte 5: \`on\` + an event's name (\`onminnow-open\`) adds a listener for it.
// Opt in: import type {} from 'minnow/svelte'.
import type { HTMLAttributes } from 'svelte/elements';`,
    `${SHARED}
type Handlers<T extends MinnowTagName> = {
  [K in keyof MinnowElementEvents[T] as \`on\${K & string}\`]?: (event: MinnowElementEvents[T][K]) => void;
};
type SvelteProps<T extends MinnowTagName> = Omit<
  HTMLAttributes<MinnowElementClasses[T]>,
  keyof Own<T>
> &
  Own<T> &
  Handlers<T>;`,
    (tags) => `declare module 'svelte/elements' {
  export interface SvelteHTMLElements {
${tags.map((t) => `${tagDoc(t, '    ')}    ${quote(t)}: SvelteProps<${quote(t)}>;`).join('\n')}
  }
}`,
  ),
};

mkdirSync(out, { recursive: true });
for (const [file, text] of Object.entries(files)) writeFileSync(join(out, file), text);

// Editor data (decision E).

/**
 * Exported type aliases that are unions of string literals, by name, read from the sources with
 * the TypeScript checker: `MinnowAlertVariant` → `['info', …]`, and derived ones such as
 * `MinnowFieldVariant` (`(typeof FIELD_VARIANTS)[number]`). The manifest records an attribute's
 * type by its alias name, which editors can't complete; this expands it (CLAUDE.md section 6,
 * Variants).
 */
const aliasValues = (() => {
  const map = new Map();
  for (const exported of indexExports) {
    const symbol =
      exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!(symbol.flags & ts.SymbolFlags.TypeAlias)) continue;
    const type = checker.getDeclaredTypeOfSymbol(symbol);
    const members = type.isUnion() ? type.types : [type];
    if (members.every((m) => m.isStringLiteral())) {
      map.set(
        exported.name,
        members.map((m) => m.value),
      );
    }
  }
  return map;
})();

const literalValues = (type) => {
  if (aliasValues.has(type)) return aliasValues.get(type).map((name) => ({ name }));
  const parts = type.split('|').map((p) => p.trim());
  return parts.every((p) => /^'[^']*'$/.test(p))
    ? parts.map((p) => ({ name: p.slice(1, -1) }))
    : undefined;
};

/** A type editors can read: an alias of string literals is written out as its union. */
const editorType = (type) =>
  aliasValues.has(type)
    ? aliasValues
        .get(type)
        .map((v) => `'${v}'`)
        .join(' | ')
    : type;
const md = (value) => ({ kind: 'markdown', value });

const htmlData = {
  version: 1.1,
  tags: elements.map((e) => ({
    name: e.tag,
    description: md(withDeprecation(e.description, e.deprecated)),
    attributes: e.allAttrs.map((a) => ({
      name: a.name,
      description: md(withDeprecation(a.description, a.deprecated)),
      ...(a.type === 'boolean' ? { valueSet: 'v' } : {}),
      ...(literalValues(a.type) ? { values: literalValues(a.type) } : {}),
    })),
  })),
};

const cssData = {
  version: 1.1,
  properties: [
    ...new Map(
      elements.flatMap((e) =>
        e.cssProps.map((p) => [p.name, { name: p.name, description: md(p.description ?? '') }]),
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name)),
  pseudoElements: [
    ...new Map(
      elements.flatMap((e) =>
        e.parts.map((p) => [
          `::part(${p.name})`,
          { name: `::part(${p.name})`, description: md(p.description ?? '') },
        ]),
      ),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name)),
};

const webTypes = {
  $schema: 'https://json.schemastore.org/web-types',
  name: pkg.name,
  version: pkg.version,
  'description-markup': 'markdown',
  'js-types-syntax': 'typescript',
  contributions: {
    html: {
      elements: elements.map((e) => ({
        name: e.tag,
        description: e.description,
        ...(e.deprecated ? { deprecated: true } : {}),
        attributes: e.allAttrs.map((a) => ({
          name: a.name,
          description: a.description,
          ...(a.deprecated ? { deprecated: true } : {}),
          value: { type: editorType(a.type), required: false },
        })),
        slots: e.slots.map((s) => ({
          name: s.name || 'default',
          description: s.description ?? '',
        })),
        events: e.events.map((ev) => ({
          name: ev.name,
          description: ev.description,
          ...(ev.deprecated ? { deprecated: true } : {}),
        })),
        js: {
          properties: e.props.map((p) => ({
            name: p.name,
            description: p.description,
            type: p.type,
            ...(p.deprecated ? { deprecated: true } : {}),
          })),
          events: e.events.map((ev) => ({
            name: ev.name,
            description: ev.description,
            type: ev.type,
            ...(ev.deprecated ? { deprecated: true } : {}),
          })),
        },
      })),
    },
    css: {
      properties: cssData.properties.map((p) => ({
        name: p.name,
        description: p.description.value,
      })),
      parts: cssData.pseudoElements.map((p) => ({
        name: p.name.slice(7, -1),
        description: p.description.value,
      })),
    },
  },
};

writeFileSync(join(dist, 'vscode.html-custom-data.json'), `${JSON.stringify(htmlData, null, 2)}\n`);
writeFileSync(join(dist, 'vscode.css-custom-data.json'), `${JSON.stringify(cssData, null, 2)}\n`);
writeFileSync(join(dist, 'web-types.json'), `${JSON.stringify(webTypes, null, 2)}\n`);

console.log(
  `build:types: ${elements.length} elements, ${elements.reduce((n, e) => n + e.events.length, 0)} events; ` +
    `${Object.keys(files).length} .d.ts files, 3 editor data files`,
);
