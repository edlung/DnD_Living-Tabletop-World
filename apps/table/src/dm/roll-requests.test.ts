import { it, expect } from 'vitest';
import {
  applyMark,
  responseWords,
  matchesRequest,
  resolveRequest,
  type RequestLine,
} from './roll-requests.ts';
import { heardWords } from './heard-roll.ts';
import type { PublicRoll } from '../link.ts';

const request: RequestLine = {
  id: '0123abcde123',
  to: 'finn',
  option: { check: { kind: 'skill', skill: 'investigation' }, dc: 10 },
  page: 2,
  scene: 'Фонарь',
  seen: [],
  answered: [],
};
const roll = {
  campaign: 'book',
  askId: request.id,
  hero: 'finn',
  who: 'Финн',
  title: 'Анализ',
  result: { label: 'Анализ', total: 10 },
} as PublicRoll;
it('resolves the exact request even after a page change and ignores replays', () => {
  const reply = resolveRequest([request], roll);
  expect(reply?.page).toBe(2);
  expect(heardWords(roll, reply?.check)).toContain('Сл 10 — успех');
  expect(resolveRequest([{ ...request, answered: ['finn'] }], roll)).toBeNull();
  expect(resolveRequest([request], { ...roll, hero: 'tess' })).toBeNull();
  expect(resolveRequest([request], { ...roll, title: 'История' })).toBeNull();
  expect(resolveRequest([], roll)).toBeNull();
});
it('keeps a separate answer for each player and the exact DC for repeated skills', () => {
  const alt = { ...request, to: null, answered: ['tess'], option: { ...request.option, dc: 14 } };
  expect(heardWords(roll, resolveRequest([alt], roll)?.check)).toContain('Сл 14 — провал');
});

it('keeps unrelated free rolls available while waiting for a reply without an ID', () => {
  const free: PublicRoll = {
    campaign: roll.campaign,
    hero: 'finn',
    who: 'Финн',
    title: 'Анализ',
    result: roll.result,
  };
  expect(matchesRequest(request, free)).toBe(true);
  expect(matchesRequest(request, { ...free, title: 'Внимательность' })).toBe(false);
  expect(matchesRequest(request, { ...free, hero: 'tess' })).toBe(false);
  expect(matchesRequest({ ...request, answered: ['finn'] }, free)).toBe(false);
});

it('keeps skipped and automatic results separate per hero, even across a late replay', () => {
  const group = { ...request, to: null, skipped: ['finn'], answered: ['tess'] };
  expect(resolveRequest([group], roll)).toBeNull();
  expect(matchesRequest(group, { ...roll, hero: 'mika' })).toBe(true);
  expect(matchesRequest(group, { ...roll, hero: 'tess' })).toBe(false);
});

it('shows each hero exactly once and never turns a skip into a failure or an answer', () => {
  const group = { ...request, to: null, seen: ['finn', 'mika', 'tess'] };
  const one = applyMark(group, 'mika', 'skipped');
  const two = applyMark(one, 'tess', 'answered');
  expect(responseWords(two, (x) => x)).toBe(
    'Ответили — tess · Пропустили — mika · Ждём ответа — finn',
  );
  expect(responseWords({ ...two, totals: { tess: 17 } }, (x) => x)).toContain('Ответили — tess 17');
  expect(applyMark(two, 'tess', 'skipped')).toBe(two);
  expect(applyMark(two, 'mika', 'answered')).toBe(two);
  expect(applyMark(two, 'finn', 'autoFailed')).toBe(two);
  expect(applyMark(request, 'tess', 'skipped')).toBe(request);
  expect(responseWords(request, (x) => x)).toBe('Доставка не подтверждена');
});
it('can close only STR and DEX saves automatically, never another method', () => {
  for (const ability of ['str', 'dex', 'wis'] as const) {
    const save: RequestLine = { ...request, option: { check: { kind: 'save', ability } } };
    const next = applyMark(save, 'finn', 'autoFailed');
    if (ability === 'wis') expect(next).toBe(save);
    else {
      expect(responseWords(next, (x) => x)).toBe('Автоматический провал — finn');
      expect(applyMark(next, 'finn', 'autoFailed')).toBe(next);
      expect(applyMark(next, 'finn', 'skipped')).toBe(next);
    }
  }
});
