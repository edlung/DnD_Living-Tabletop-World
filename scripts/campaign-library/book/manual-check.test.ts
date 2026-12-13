import { expect, it } from 'vitest';
import { manualCheckDifficulties } from '../../../packages/contracts/src/campaign/manual-check.ts';
import { readCheckLine } from './check-line.ts';

it('keeps both printed difficulties when the DM must choose the ability for the installation', () => {
  expect(
    manualCheckDifficulties(readCheckLine('Один рискованный монтаж Сл 12, с помощью Сл 10.')),
  ).toEqual([12, 10]);
  expect(manualCheckDifficulties(readCheckLine('Без бросков.'))).toEqual([]);
  expect(manualCheckDifficulties(readCheckLine('Анализ Сл 12'))).toEqual([]);
  expect(manualCheckDifficulties(readCheckLine('По выбору DC 15 / DC 15.'))).toEqual([15]);
});
