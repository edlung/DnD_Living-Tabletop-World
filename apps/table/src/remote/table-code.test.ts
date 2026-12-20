import { describe, expect, it } from 'vitest';

import { cleanCode, codeWords, newCode, seal, tableId, unseal } from './table-code.ts';

describe('the table kept by a code', () => {
  it('makes codes of sixteen signs nobody misreads, and reads them back as typed', () => {
    const code = newCode();
    expect(code).toMatch(/^[2-9A-HJKMNP-TW-Z]{16}$/);
    expect(newCode()).not.toBe(code);
    expect(codeWords('ABCDEFGHJKMNPQRS')).toBe('ABCD-EFGH-JKMN-PQRS');
    expect(cleanCode(' abcd-efgh jkmn-pqrs ')).toBe('ABCDEFGHJKMNPQRS');
    expect(cleanCode('ABCD-EFGH-JKMN-PQR')).toBeNull();
    expect(cleanCode('ABCD-EFGH-JKMN-PQR0')).toBeNull();
    // A byte past the alphabet's last whole round is skipped.
    const fixed = (bytes: Uint8Array) => bytes.map((_, i) => (i % 2 ? 0 : 255));
    expect(newCode(fixed)).toBe('2222222222222222');
  });

  it('keeps the table under an id that is neither the code nor its key', async () => {
    const id = await tableId('ABCDEFGHJKMNPQRS');
    expect(id).toMatch(/^[0-9a-f]{32}$/);
    expect(await tableId('ABCDEFGHJKMNPQRS')).toBe(id);
    expect(await tableId('ABCDEFGHJKMNPQRT')).not.toBe(id);
  });

  it('seals the table so only the code opens it', async () => {
    const text = JSON.stringify({ kind: 'ltw-table-state', entries: { a: 'Финн' } });
    const sealed = await seal('ABCDEFGHJKMNPQRS', text);
    expect(sealed.v).toBe(1);
    expect(sealed.data).not.toContain('Финн');
    expect(await unseal('ABCDEFGHJKMNPQRS', sealed)).toBe(text);
    await expect(unseal('ABCDEFGHJKMNPQRT', sealed)).rejects.toThrow();
  });
});
