import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

/**
 * Proves the import restrictions in eslint.config.js are wired to the
 * declared boundaries by linting probe sources at virtual paths.
 * Type-aware rules are disabled because the probe files do not exist on disk.
 */
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const eslint = new ESLint({
  cwd: ROOT,
  overrideConfig: [tseslint.configs.disableTypeChecked],
});

async function restrictedImports(filePath: string, source: string): Promise<string[]> {
  const [result] = await eslint.lintText(source, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === 'no-restricted-imports')
    .map((message) => message.message);
}

describe('ESLint module-boundary enforcement', () => {
  it.each([
    ['packages/dice/src/probe.ts', "import '@ltw/sound';", /may depend only on/],
    ['packages/sound/src/probe.ts', "import '@ltw/dice';", /may depend only on/],
    ['packages/dice/src/probe.ts', "import 'openai';", /ai-providers/],
    ['apps/table/src/probe.ts', "import 'node:fs';", /server-io/],
    ['apps/table/src/probe.ts', "import 'pg';", /persistence-drivers/],
    ['apps/table/src/probe.ts', "import '@anthropic-ai/sdk';", /ai-providers/],
  ])('%s rejects %s', async (filePath, source, expected) => {
    const messages = await restrictedImports(filePath, source);

    expect(
      messages.some((message) => expected.test(message)),
      messages.join('\n'),
    ).toBe(true);
  });

  it.each([
    ['apps/table/src/probe.ts', "import '@ltw/dice';"],
    ['apps/table/src/probe.ts', "import '@ltw/sound';"],
    ['apps/table/src/probe.ts', "import 'qrcode-generator';"],
  ])('%s allows %s', async (filePath, source) => {
    expect(await restrictedImports(filePath, source)).toEqual([]);
  });
});
