import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export const site = 'https://ltw.vardahei.tech/lighthouse/';

// The web edition has its own release cycle. Pin the public site/ rows of that release's
// SHA256SUMS independently of both the portable files and the responses being checked.
export const release = '7f38d6ea909c';
const siteDigest = 'b9d7f86a9eb1ca5f8f531f63813bf1940ae3463e91e7ec83282a8d5fd96ffdd8';

export function parseSite(text: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const line of text.trimEnd().split('\n')) {
    const match = /^([a-f0-9]{64}) {2}site\/([a-zA-Z0-9._/-]+)$/.exec(line);
    const name = match?.[2];
    assert(name && match[1], 'Invalid Lighthouse site checksum');
    assert(
      !name.split('/').some((part) => !part || part === '.' || part === '..'),
      'Invalid site path',
    );
    assert(!files.has(name), `Duplicate site file ${name}`);
    files.set(name, match[1]);
  }
  return files;
}

export async function publishedFiles(): Promise<Map<string, string>> {
  const data = await readFile(new URL('./hosted.sha256', import.meta.url), 'utf8');
  const text = data.replaceAll('\r\n', '\n');
  assert.equal(hash('sha256', text), siteDigest, `Invalid checksum list for release ${release}`);
  return parseSite(text);
}

type RequestFile = (url: URL, init: RequestInit) => Promise<Response>;

export async function checkFiles(
  files: ReadonlyMap<string, string>,
  request: RequestFile = fetch,
): Promise<void> {
  assert(files.size > 0, 'No files to check');
  const queue = files.entries();
  async function worker() {
    for (const [name, expected] of queue) {
      const response = await request(new URL(name, site), {
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      });
      assert.equal(response.status, 200, `Unexpected HTTP status for ${name}`);
      // A missing file may return the shelf's HTML with HTTP 200.
      const actual = hash('sha256', new Uint8Array(await response.arrayBuffer()));
      assert.equal(actual, expected, `VPS file differs from the expected version of ${name}`);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
}
