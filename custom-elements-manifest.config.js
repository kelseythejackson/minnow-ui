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

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts'],
  outdir: '.',
  litelement: true,
  packagejson: false,
  plugins: [omitInherited(), dropInternalModules()],
};
