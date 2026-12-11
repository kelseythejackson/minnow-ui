// Checks the package a user would install (run `npm run build:cdn` and `npm run build:types`
// first, as prepack does). Packs the tarball, then:
//
// - lints it: publint (package.json and file layout), and arethetypeswrong for ESM consumers
//   (Minnow is ESM only, so CommonJS resolution is not checked; the CSS exports have no types);
// - reads its files: nothing from tests, no declaration maps, every source map carries its
//   source (src/ isn't published), and every export target is present;
// - installs it in an empty project (Lit linked from this repository) and uses it there: it
//   imports in Node with no DOM, type-checks under `bundler` and `node16` resolution, and a
//   bundle of one component leaves the unrelated ones out. The framework typings need each
//   framework's own types, so `npm run check:types` checks them instead.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = (name) => join(root, 'node_modules', '.bin', name);
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

let failures = 0;
const report = (name, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && detail.trim() ? `\n${detail}` : ''}`);
};
const run = (cmd, args, cwd = root) => {
  try {
    return { ok: true, out: execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: 'pipe' }) };
  } catch (error) {
    return { ok: false, out: `${error.stdout ?? ''}${error.stderr ?? ''}` };
  }
};
const indent = (text) =>
  text
    .trim()
    .split('\n')
    .map((l) => `    ${l}`)
    .join('\n');

const work = mkdtempSync(join(tmpdir(), 'minnow-package-'));
try {
  // npm pack without scripts: the caller has built dist/ already.
  const packed = JSON.parse(
    run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', work]).out,
  )[0];
  const tarball = join(work, packed.filename);
  const files = packed.files.map((f) => f.path);
  console.log(`== ${packed.filename}: ${files.length} files, ${Math.round(packed.size / 1024)} KB`);

  console.log('== lint');
  {
    const { ok, out } = run(bin('publint'), ['--strict']);
    report('publint', ok && !/warning|error|suggestion/i.test(out), ok ? '' : indent(out));
  }
  {
    const cssExports = Object.keys(pkg.exports).filter((e) => e.endsWith('.css'));
    const { ok, out } = run(bin('attw'), [
      tarball,
      '--profile',
      'esm-only',
      '--exclude-entrypoints',
      ...cssExports,
    ]);
    report('arethetypeswrong (ESM)', ok, ok ? '' : indent(out));
  }

  console.log('== contents');
  const pkgDir = join(work, 'project', 'node_modules', 'minnow');
  mkdirSync(pkgDir, { recursive: true });
  run('tar', ['-xzf', tarball, '-C', pkgDir, '--strip-components=1']);
  {
    const bad = files.filter((f) => /\.test\.|\.spec\.md$|\.d\.ts\.map$/.test(f));
    report('no tests, specs, or declaration maps', bad.length === 0, indent(bad.join('\n')));
  }
  {
    const maps = files.filter((f) => f.endsWith('.js.map') && !f.startsWith('dist/cdn/'));
    const empty = maps.filter((f) => {
      const map = JSON.parse(readFileSync(join(pkgDir, f), 'utf8'));
      return !map.sourcesContent?.length || map.sourcesContent.some((s) => !s);
    });
    report(
      `every source map carries its source (${maps.length} maps)`,
      maps.length > 0 && empty.length === 0,
      indent(empty.slice(0, 10).join('\n')),
    );
  }
  {
    const targets = Object.values(pkg.exports).flatMap((v) =>
      typeof v === 'string' ? [v] : Object.values(v),
    );
    const missing = targets.filter((t) => !files.includes(t.replace(/^\.\//, '')));
    report(
      `every export target is in the package (${targets.length})`,
      missing.length === 0,
      indent(missing.join('\n')),
    );
  }

  // A consumer project: the extracted package, plus Lit from this repository.
  const project = join(work, 'project');
  for (const dep of ['lit', 'lit-html', 'lit-element', '@lit']) {
    symlinkSync(join(root, 'node_modules', dep), join(project, 'node_modules', dep));
  }
  writeFileSync(join(project, 'package.json'), '{ "type": "module", "private": true }\n');
  const componentExports = Object.entries(pkg.exports)
    .filter(([key, v]) => typeof v === 'object' && v.default && key !== '.' && key !== './localize')
    .map(([key]) => `minnow/${key.slice(2)}`);

  console.log('== use');
  {
    const imports = ['minnow', 'minnow/localize', ...componentExports]
      .map((s) => `await import(${JSON.stringify(s)});`)
      .join(' ');
    const { ok, out } = run(process.execPath, ['--input-type=module', '-e', imports], project);
    report(
      `imports in Node with no DOM (${componentExports.length + 2} entry points)`,
      ok,
      indent(out),
    );
  }
  writeFileSync(
    join(project, 'app.ts'),
    `import 'minnow/button';
import type { MinnowButton } from 'minnow';
import { registerTranslation } from 'minnow/localize';

const button: MinnowButton = document.createElement('minnow-button');
button.variant = 'primary';
// @ts-expect-error: not one of Button's variants
button.variant = 'ghost';
void registerTranslation;
`,
  );
  for (const [resolution, module] of [
    ['bundler', 'esnext'],
    ['node16', 'node16'],
  ]) {
    writeFileSync(
      join(project, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'es2022',
          module,
          moduleResolution: resolution,
          lib: ['es2022', 'dom', 'dom.iterable'],
          strict: true,
          noEmit: true,
          types: [],
        },
        files: ['app.ts'],
      }),
    );
    const { ok, out } = run(bin('tsc'), ['-p', project]);
    report(`type-checks a consumer under ${resolution} resolution`, ok, indent(out));
  }
  {
    const bundle = async (source) => {
      const result = await build({
        stdin: { contents: source, resolveDir: project, loader: 'js' },
        bundle: true,
        minify: true,
        format: 'esm',
        write: false,
        logLevel: 'silent',
      });
      return result.outputFiles[0].text;
    };
    const one = await bundle(`import 'minnow/button';`);
    const all = await bundle(`import 'minnow';`);
    const unrelated = ['minnow-combobox', 'minnow-table', 'minnow-carousel', 'minnow-treegrid'];
    const found = unrelated.filter((tag) => one.includes(tag));
    report(
      `minnow/button bundles alone (${Math.round(one.length / 1024)} KB of ${Math.round(all.length / 1024)} KB, minified)`,
      one.includes('minnow-button') && found.length === 0,
      found.length ? `    also bundled: ${found.join(', ')}` : '',
    );
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures > 0) {
  console.error(`check:package: ${failures} check(s) failed`);
  process.exit(1);
}
console.log('check:package: every check passed');
