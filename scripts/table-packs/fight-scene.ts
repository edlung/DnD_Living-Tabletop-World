import { mentionAt } from './places.ts';

/**
 * Which scene of an evening a fight belongs to (offline Stage 1510), so that «Начать бой» stands on
 * the page the DM reads when the fight can begin. A campaign's data ties a fight to a chapter, not
 * to a scene; the scene is read from the book's own words, the surest first:
 *
 * 1. the fight's trigger says it («Вечер 8, сцена 2»);
 * 2. a scene is titled as the fight;
 * 3. a scene names the fight in quotes («…бой «Смотрители причала»»), then without them;
 * 4. a scene names it in another case («со смотрителями причала»);
 * 5. else, as before this stage: the first scene at the fight's place, a scene that speaks of a
 *    fight, the evening's last scene.
 *
 * `rule` says which one decided, for the library's test and the stage's report.
 */
export interface ScenePage {
  readonly title?: string;
  readonly readAloud?: string;
  readonly text?: string;
  readonly choices?: readonly string[];
  readonly place?: string;
}

export interface SceneFight {
  readonly title: string;
  readonly trigger?: string;
  readonly location?: string;
}

export type SceneRule =
  'trigger' | 'title' | 'quoted' | 'named' | 'case' | 'place' | 'word' | 'last';

const plain = (text: string): string => text.toLowerCase().replaceAll('ё', 'е');
const words = (page: ScenePage): string =>
  plain([page.readAloud ?? '', page.text ?? '', ...(page.choices ?? [])].join('\n'));

/** The scene the trigger names for this evening: «Вечер 8, сцена 2» → 1 (from zero), else −1. */
function sceneInTrigger(trigger: string, chapter: number, scenes: number): number {
  for (const match of plain(trigger).matchAll(/вечер\s+(\d+),\s*сцена\s+(\d+)/g)) {
    const scene = Number(match[2]);
    if (Number(match[1]) === chapter && scene >= 1 && scene <= scenes) return scene - 1;
  }
  return -1;
}

export function sceneOfFight(
  pages: readonly ScenePage[],
  fight: SceneFight,
  chapter: number,
): { readonly scene: number; readonly rule: SceneRule } {
  const title = plain(fight.title).trim();
  const found = (rule: SceneRule, test: (page: ScenePage) => boolean) => {
    const scene = pages.findIndex(test);
    return scene < 0 ? null : { scene, rule };
  };
  const told = sceneInTrigger(fight.trigger ?? '', chapter, pages.length);
  if (told >= 0) return { scene: told, rule: 'trigger' };
  const quoted = [`«${title}»`, `„${title}“`, `"${title}"`];
  return (
    (title ? found('title', (page) => plain(page.title ?? '').includes(title)) : null) ??
    (title ? found('quoted', (page) => quoted.some((q) => words(page).includes(q))) : null) ??
    (title ? found('named', (page) => words(page).includes(title)) : null) ??
    (title ? found('case', (page) => mentionAt(words(page), fight.title) >= 0) : null) ??
    (fight.location ? found('place', (page) => page.place === fight.location) : null) ??
    found('word', (page) => plain(page.text ?? '').includes('бой')) ?? {
      scene: Math.max(0, pages.length - 1),
      rule: 'last',
    }
  );
}
