/**
 * Custom Elements Manifest analyzer config (CLAUDE.md section 2: API docs generated from
 * JSDoc into a Custom Elements Manifest). Run with `npm run docs:manifest`.
 *
 * Public API is read from the class JSDoc tags required by CLAUDE.md section 6:
 * @attr, @fires, @slot, @csspart, @cssprop. The analyzer handles these natively.
 *
 * src/internal/ is analyzed so members that components get from the shared form mixins
 * (FormAssociatedMixin, FormControlMixin) appear on each component. The internal modules are
 * not exported by the package, so `dropInternalModules` removes them from the output after
 * inheritance has been resolved.
 */

const INTERNAL = 'src/internal/';

/** Removes src/internal modules and references to them; inherited members stay. */
function dropInternalModules() {
  return {
    name: 'minnow-drop-internal-modules',
    packageLinkPhase({ customElementsManifest }) {
      const isInternal = (ref) => (ref?.module ?? '').replace(/^\//, '').startsWith(INTERNAL);
      customElementsManifest.modules = customElementsManifest.modules
        .filter((mod) => !mod.path.startsWith(INTERNAL))
        // The analyzer's module order varies between runs; sort by path so the same sources
        // always give the same file, and a changed file means changed API (2026-11-29).
        .sort((a, b) => a.path.localeCompare(b.path));
      for (const mod of customElementsManifest.modules) {
        for (const decl of mod.declarations ?? []) {
          if (decl.mixins) {
            decl.mixins = decl.mixins.filter((mixin) => !isInternal(mixin));
            if (!decl.mixins.length) delete decl.mixins;
          }
          for (const item of [...(decl.members ?? []), ...(decl.attributes ?? [])]) {
            if (isInternal(item.inheritedFrom)) delete item.inheritedFrom;
          }
        }
      }
    },
  };
}

/**
 * `@omit <name> …` in a class's JSDoc removes members and attributes it inherits but doesn't use
 * (Command Palette has no close button, so Dialog's `close-label` and `no-close-button` do nothing
 * there). Names may be attribute or property names. Applied after inheritance is resolved.
 */
function omitInherited() {
  const omitted = new Map();
  return {
    name: 'minnow-omit-inherited',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node) || !node.name) return;
      const names = ts
        .getJSDocTags(node)
        .filter((tag) => tag.tagName.text === 'omit')
        .flatMap((tag) => String(tag.comment ?? '').split(/\s+/))
        .filter(Boolean);
      if (names.length) omitted.set(`${moduleDoc.path}#${node.name.text}`, new Set(names));
    },
    packageLinkPhase({ customElementsManifest }) {
      for (const mod of customElementsManifest.modules) {
        for (const decl of mod.declarations ?? []) {
          const names = omitted.get(`${mod.path}#${decl.name}`);
          if (!names) continue;
          const drop = (item) => names.has(item.name) || names.has(item.fieldName);
          const attributes = (decl.attributes ?? []).filter(drop);
          for (const attr of attributes) if (attr.fieldName) names.add(attr.fieldName);
          decl.attributes = decl.attributes?.filter((item) => !drop(item));
          decl.members = decl.members?.filter((item) => !drop(item));
        }
      }
    },
  };
}

/**
 * Removes contributor notes from the text readers see. JSDoc cites the spec, its decisions, and
 * CLAUDE.md for contributors ("(decision C)", "(CLAUDE.md section 4)", "Spec: …spec.md"), but the
 * manifest feeds the docs site's API tables and the editor hovers, where those notes mean nothing.
 * The source comments keep them.
 *
 * - A parenthetical that starts with a reference is dropped whole: "(decision C)",
 *   "(tag.spec.md, Deviations)", "(CLAUDE.md section 6, Labels)", "(measured, Stage 5)".
 * - A reference at the end of a parenthetical with other content is cut from it:
 *   "(`rowheader`, decision C)" becomes "(`rowheader`)".
 * - A trailing ", decision D." or " in Stage 5." loses the reference.
 * - A `@summary` of "<Name>. Spec: <path>" keeps only what follows the path, and is dropped when
 *   nothing does, so editors show the description.
 *
 * References are decisions, amendments, `*.spec.md` / `*.visual.md` / `docs/*.md` paths,
 * CLAUDE.md, build stages, and "measured" / "found in" notes. Write reader-facing text without
 * them, and put a reference in parentheses (or after a comma or semicolon at the end of one) so
 * it is stripped.
 */
const S = String.raw`\s+`;
const REF = String.raw`(?:spec,?${S}(?:and${S})?)?(?:decisions?${S}[A-Z]\d?\b|[\w./-]+\.(?:spec|visual)\.md|CLAUDE\.md|docs/[\w./-]+\.md|Stage${S}\d|measured\b|found${S}(?:in|\d)|amendments?\b|spec\b)`;
/** Also "(Combobox decision J)" and "(Treeview's decision H)": another component's decision. */
const LEADING_REF = new RegExp(
  String.raw`\s?\((?:[A-Z][\w-]*(?:'s)?${S}(?=decision))?${REF}[^()]*\)`,
  'g',
);
const TRAILING_REF = new RegExp(
  String.raw`([,;:]${S}(?:and${S})?(?:Keyboard${S}and${S})?${REF}[^()]*)(?=\))`,
  'g',
);
const BARE_REF = new RegExp(
  String.raw`,?${S}(?:decision${S}[A-Z]\d?|in${S}Stage${S}\d)(?=\.)`,
  'g',
);
const SPEC_IN_SUMMARY = /\s*Spec:\s+\S+/;

function stripContributorNotes() {
  const clean = (text) =>
    text
      .replace(LEADING_REF, '')
      .replace(TRAILING_REF, '')
      .replace(BARE_REF, '')
      .replace(/ +([.,;:])(?!\.)/g, '$1');
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object') return;
    if (typeof node.summary === 'string' && SPEC_IN_SUMMARY.test(node.summary)) {
      // "Toolbar. Spec: <path>" says nothing a hover needs; keep any text after the path.
      const rest = node.summary.replace(/^[^.]+\.\s*Spec:\s+\S+\s*/, '').trim();
      if (rest) node.summary = rest;
      else delete node.summary;
    }
    for (const key of ['description', 'summary', 'deprecated']) {
      if (typeof node[key] === 'string') node[key] = clean(node[key]);
    }
    for (const value of Object.values(node)) walk(value);
  };
  return {
    name: 'minnow-strip-contributor-notes',
    packageLinkPhase({ customElementsManifest }) {
      walk(customElementsManifest.modules);
    },
  };
}

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts'],
  outdir: '.',
  litelement: true,
  packagejson: false,
  plugins: [omitInherited(), dropInternalModules(), stripContributorNotes()],
};
