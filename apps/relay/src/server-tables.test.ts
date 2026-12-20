import { mkdtemp, rm } from 'node:fs/promises';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createRelay } from './server.ts';
import { TableStore } from './tables.ts';

/**
 * Offline Stage 1710 (ADR 0109): a table's ciphertext put from an allowed origin and taken back,
 * over a real loopback socket; without a folder the routes are off.
 */
const ORIGIN = 'https://table.example';
const id = 'f'.repeat(32);
let dir = '';
let servers: ReturnType<typeof createRelay>[] = [];

async function start(withTables: boolean): Promise<number> {
  const tables = withTables ? new TableStore(dir) : undefined;
  await tables?.ready();
  const server = createRelay({ origins: [ORIGIN], ...(tables ? { tables } : {}) });
  servers.push(server);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  return (server.address() as AddressInfo).port;
}

function call(
  port: number,
  method: string,
  path: string,
  body?: string,
  headers: Record<string, string> = {},
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (chunk: string) => {
        text += chunk;
      });
      res.on('end', () => {
        resolve({ status: res.statusCode ?? 0, text });
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'ltw-relay-tables-'));
});
afterEach(async () => {
  for (const server of servers) {
    server.closeAllConnections();
    server.close();
  }
  servers = [];
  await rm(dir, { recursive: true, force: true });
});

const sealed = JSON.stringify({ v: 1, iv: 'AAAAAAAAAAAAAAAA', data: 'c2VhbGVk' });

describe('tables kept by a code over HTTP', () => {
  it('puts a table from the site and gives it back to anyone with its id', async () => {
    const port = await start(true);
    const path = `/relay/v1/tables/${id}`;
    expect((await call(port, 'GET', path)).status).toBe(404);
    const put = await call(port, 'PUT', path, sealed, { origin: ORIGIN });
    expect(put).toEqual({ status: 200, text: '{"kept":true}' });
    const got = await call(port, 'GET', path);
    expect(got.status).toBe(200);
    expect(JSON.parse(got.text)).toEqual(JSON.parse(sealed));
  });

  it('refuses another origin, another shape, a wrong id and another method', async () => {
    const port = await start(true);
    const path = `/relay/v1/tables/${id}`;
    expect((await call(port, 'PUT', path, sealed, { origin: 'https://evil.example' })).status).toBe(
      403,
    );
    expect((await call(port, 'PUT', path, sealed)).status).toBe(403);
    expect((await call(port, 'PUT', path, '{"v":1}', { origin: ORIGIN })).status).toBe(400);
    expect((await call(port, 'GET', '/relay/v1/tables/ABC')).status).toBe(404);
    expect((await call(port, 'POST', path, sealed, { origin: ORIGIN })).status).toBe(405);
  });

  it('is off without a folder', async () => {
    const port = await start(false);
    expect((await call(port, 'GET', `/relay/v1/tables/${id}`)).status).toBe(503);
  });
});
