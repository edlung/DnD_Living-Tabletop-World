import { describe, expect, it } from 'vitest';

import { framed } from './prompts.ts';
import { nameIn, readPaths, readStory, saysYou } from './rules.ts';
import { BOOK, PATHS, STORY } from './testing.ts';

const frame = framed(BOOK);
type Paths = typeof PATHS;
/** What is wrong with the paths once one thing in them is changed. */
const faults = (change: (paths: Paths) => unknown): string => {
  const paths = structuredClone(PATHS);
  change(paths);
  return readPaths(paths, frame).faults.join('\n');
};

describe('a story', () => {
  it('is taken when it keeps the rules, and told what it breaks', () => {
    expect(readStory(STORY, ['rada', 'yard']).faults).toEqual([]);
    const said = readStory({ ...STORY, about: `${STORY.about} Его бонус 3.`, tie: 'tower' }, [
      'rada',
    ]);
    expect(said.faults.join('\n')).toMatch(/tie: нужен один из ключей rada/);
    expect(said.faults.join('\n')).toMatch(/слово правил/);
    expect(readStory({ about: 1 }, ['rada']).story).toBeNull();
    const other = { ...STORY, story: `${STORY.story} Он шёл за Финном.` };
    expect(readStory(other, ['rada'], ['Финн Лист']).faults.join()).toMatch(
      /другой герой книги «Финном»/,
    );
  });
});

describe('two paths', () => {
  it('are taken in the shape the book’s own heroes have', () => {
    const { draft, faults: none } = readPaths(PATHS, frame);
    expect(none).toEqual([]);
    expect(draft?.paths[0].threads).toHaveLength(3);
    expect(Object.keys(draft?.paths[1].skillAt ?? {})).toEqual(['b2', 'c2']);
  });

  it('name nobody of the story to the player, and no other hero to anybody', () => {
    expect(
      faults(
        (x) =>
          (x.paths.first.deed = 'Открой то, что заперла Рада, и скажи ей об этом вслух сразу.'),
      ),
    ).toMatch(/игрок прочтёт имя из истории «Рада»/);
    expect(faults((x) => (x.bond = PATHS.bond.replace('Рада помнит', 'Финн помнит')))).toMatch(
      /назван другой герой «Финн»/,
    );
    // The master may read of the story's people.
    expect(faults(() => undefined)).toBe('');
  });

  it('stand on scenes the book has, in their turn', () => {
    expect(
      faults(
        (x) =>
          (x.paths.first.deedAt[0] = {
            scene: 'z9',
            text: PATHS.paths.first.deedAt[0]?.text ?? '',
          }),
      ),
    ).toMatch(/сцены \[z9\] в книге нет/);
    const at = (scene: string) => ({ scene, text: PATHS.paths.first.deedAt[0]?.text ?? '' });
    expect(faults((x) => (x.paths.first.deedAt = [at('c2'), at('c3')]))).toMatch(
      /первых двух третях/,
    );
    expect(faults((x) => (x.paths.first.skillAt = [at('a1')]))).toMatch(/приём не раньше 20%/);
    expect(faults((x) => (x.paths.second.deedAt = [at('a1')]))).toMatch(/в одной сцене a1/);
  });

  it('take no title the book has given, no rules word, no other way of speaking to the player', () => {
    expect(faults((x) => (x.paths.first.skill = 'По спинам видно'))).toMatch(
      /название «По спинам видно» в книге уже есть/,
    );
    expect(
      faults(
        (x) =>
          (x.paths.first.echo =
            'В любом бою получаешь преимущество и ещё два хита сверху каждый раз.'),
      ),
    ).toMatch(/слово правил/);
    expect(
      faults(
        (x) => (x.paths.first.gift = 'Кому вы отдадите ключ со связки и что попросите открыть?'),
      ),
    ).toMatch(/говорит игроку «ты», а здесь «вы»/);
    expect(
      faults(
        (x) =>
          (x.paths.first.epilogue =
            'Щеколда счищена мелом и блестит на солнце у самой двери. Мирон доволен.'),
      ),
    ).toMatch(/epilogue: в конце нужен вопрос/);
  });

  it('are refused whole when the answer is of another shape', () => {
    for (const odd of [null, [], 'text', {}, { paths: [] }])
      expect(readPaths(odd, frame).faults.length).toBeGreaterThan(0);
  });
});

describe('names', () => {
  it('are found in any case, and a title is not one', () => {
    expect(nameIn('Рада Лис')?.test('Щеколду подпёрли у Рады на кухне')).toBe(true);
    expect(nameIn('Матвей')?.test('Он пришёл к Матвею')).toBe(true);
    expect(nameIn('Рада')?.test('Он был рад и радовался')).toBe(false);
    expect(nameIn('Мастер Ильер')?.test('Мастер назовёт одну вещь')).toBe(false);
    expect(nameIn('Мастер Ильер')?.test('Он видел Ильера')).toBe(true);
  });
  it('the book’s way of speaking is heard from its own paths', () => {
    expect(saysYou('Отдай мел. Ты пойдёшь следом, и тебе скажут.')).toBe('ты');
    expect(saysYou('Отдайте мел. Вы пойдёте следом, и вам скажут.')).toBe('вы');
  });
});
