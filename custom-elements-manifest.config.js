/**
 * Custom Elements Manifest analyzer config (CLAUDE.md section 2: API docs generated from
 * JSDoc into a Custom Elements Manifest). Run with `npm run docs:manifest`.
 *
 * Public API is read from the class JSDoc tags required by CLAUDE.md section 6:
 * @attr, @fires, @slot, @csspart, @cssprop. The analyzer handles these natively.
 */
export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/internal/**'],
  outdir: '.',
  litelement: true,
  packagejson: false,
};
