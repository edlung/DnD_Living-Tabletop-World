import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Verifies that workspace manifests and build wiring follow the dependency
 * graph declared in workspace-boundaries.json (docs/adr/0004-module-boundaries.md).
 * Import-level enforcement is covered by eslint-boundaries.test.ts.
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

interface Boundaries {
  moduleGroups: Record<string, string[]>;
  packages: Record<
    string,
    {
      path: string;
      mayDependOn: string[];
      forbiddenGroups: string[];
      forbiddenNames?: Record<string, string[]>;
      /** Further public entry points: subpath → source file (docs/adr/0004 amendment 2026-11-02). */
      entryPoints?: Record<string, string>;
      browser?: boolean;
    }
  >;
}

interface Manifest {
  name: string;
  exports?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

const readJson = async <T>(path: string): Promise<T> =>
  JSON.parse(await readFile(join(ROOT, path), 'utf8')) as T;

const boundaries = await readJson<Boundaries>('workspace-boundaries.json');
const entries = Object.entries(boundaries.packages);

// As pnpm counts them: a directory with a package.json. The native apps' projects (`apps/ios`,
// `apps/android`, `apps/native-shim`; docs/adr/0070-native-apps.md) have none and import nothing.
const workspaceDirs = (
  await Promise.all(
    ['apps', 'packages'].map(async (parent) =>
      (await readdir(join(ROOT, parent), { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => `${parent}/${entry.name}`),
    ),
  )
)
  .flat()
  .filter((dir) => existsSync(join(ROOT, dir, 'package.json')));

const manifests = new Map(
  await Promise.all(
    workspaceDirs.map(
      async (dir) => [dir, await readJson<Manifest>(`${dir}/package.json`)] as const,
    ),
  ),
);

const allDependencies = (manifest: Manifest) =>
  Object.keys({
    ...manifest.dependencies,
    ...manifest.devDependencies,
    ...manifest.peerDependencies,
  });

const matchesModule = (dependency: string, pattern: string) =>
  pattern.endsWith('/*')
    ? dependency.startsWith(pattern.slice(0, -1)) || dependency === pattern.slice(0, -2)
    : dependency === pattern;

describe('workspace boundaries', () => {
  it('declares every workspace directory exactly once, at its real path', () => {
    const declared = entries.map(([name, rule]) => [rule.path, name]).sort();
    const actual = [...manifests].map(([dir, manifest]) => [dir, manifest.name]).sort();

    expect(actual).toEqual(declared);
  });

  it('declares a dependency graph that is acyclic and references known packages', () => {
    const visiting = new Set<string>();
    const done = new Set<string>();
    const visit = (name: string): void => {
      if (done.has(name)) return;
      expect(visiting.has(name), `dependency cycle through ${name}`).toBe(false);
      visiting.add(name);
      for (const next of boundaries.packages[name]?.mayDependOn ?? []) {
        expect(boundaries.packages[next], `${name} -> unknown ${next}`).toBeDefined();
        visit(next);
      }
      visiting.delete(name);
      done.add(name);
    };
    entries.forEach(([name]) => {
      visit(name);
    });
  });

  it('keeps the table client and its packages off any network or storage driver', () => {
    for (const [name, rule] of entries) {
      // The one server part: the stateless relay for players' rolls (ADR 0077), with no storage.
      if (name === '@ltw/relay') {
        expect(rule.mayDependOn, name).toEqual([]);
        expect(rule.forbiddenGroups.sort(), name).toEqual(['ai-providers', 'persistence-drivers']);
        expect(rule.browser, name).toBe(false);
        continue;
      }
      // The only one that may ask a model for anything (ADR 0126): a server of its own, which no
      // other package depends on.
      if (name === '@ltw/studio') {
        expect(rule.mayDependOn, name).toEqual([]);
        expect(rule.forbiddenGroups, name).toEqual(['persistence-drivers']);
        expect(rule.browser, name).toBe(false);
        continue;
      }
      expect(rule.mayDependOn, name).not.toContain('@ltw/studio');
      expect(rule.mayDependOn.filter((dep) => dep.startsWith('@ltw/') && dep !== name)).toEqual(
        rule.mayDependOn,
      );
      expect(rule.forbiddenGroups.sort(), name).toEqual([
        'ai-providers',
        'persistence-drivers',
        'server-io',
      ]);
      expect(rule.browser, name).toBe(true);
    }
  });

  it.each(entries)('%s declares only permitted dependencies', (_name, rule) => {
    const manifest = manifests.get(rule.path);
    if (!manifest) throw new Error(`missing manifest for ${rule.path}`);
    const dependencies = allDependencies(manifest);

    const workspaceDeps = dependencies.filter((dep) => dep.startsWith('@ltw/'));
    expect(workspaceDeps.filter((dep) => !rule.mayDependOn.includes(dep))).toEqual([]);

    const forbidden = rule.forbiddenGroups.flatMap((group) => boundaries.moduleGroups[group] ?? []);
    expect(
      dependencies.filter((dep) => forbidden.some((pattern) => matchesModule(dep, pattern))),
    ).toEqual([]);
  });

  it.each(entries.filter(([, rule]) => rule.path.startsWith('packages/')))(
    '%s exposes its declared public entry points only',
    (_name, rule) => {
      const manifest = manifests.get(rule.path);
      const further = Object.entries(rule.entryPoints ?? {});
      expect(Object.keys(manifest?.exports ?? {})).toEqual(['.', ...further.map(([path]) => path)]);
      expect(manifest?.exports?.['.']).toEqual({
        '@ltw/source': './src/index.ts',
        types: './dist/index.d.ts',
        default: './dist/index.js',
      });
      for (const [path, source] of further) {
        const built = source.replace(/^src\//, './dist/').replace(/\.ts$/, '');
        expect(manifest?.exports?.[path]).toEqual({
          '@ltw/source': `./${source}`,
          types: `${built}.d.ts`,
          default: `${built}.js`,
        });
      }
    },
  );

  it('builds every workspace project, each confined to its own src/', async () => {
    const build = await readJson<{ references: { path: string }[] }>('tsconfig.build.json');
    expect(build.references.map((ref) => ref.path).sort()).toEqual(
      entries.map(([, rule]) => `${rule.path}/tsconfig.build.json`).sort(),
    );

    for (const [, rule] of entries) {
      const config = await readJson<{ compilerOptions: Record<string, unknown> }>(
        `${rule.path}/tsconfig.build.json`,
      );
      expect(config.compilerOptions).toMatchObject({ composite: true, rootDir: 'src' });
    }
  });
});
