import type { FoundryContext, FoundryDocument } from './foundry-model.ts';
import { tokenSize } from './foundry-actors.ts';

/**
 * The campaign's maps as Foundry VTT scenes (docs/adr/0076-campaign-export.md §3): the world map
 * with a note on each place, linked to the place's page; a battle scene for each encounter whose
 * place has a battle map, its grid from the map's width and the battlefield's, its combatants on
 * their squares. Foundry wants a grid of at least 50 pixels: a smaller one is drawn at 50, the
 * picture stretched to fit.
 */
const MIN_GRID = 50;

export function worldScene(context: FoundryContext, folder: string): FoundryDocument | null {
  const map = context.content.worldMap;
  if (!map) return null;
  const notes = context.content.places
    .filter((place) => place.pin !== undefined)
    .map((place) => ({
      _id: context.id(`note:${place.key}`),
      entryId: context.id('journal:places'),
      pageId: context.id(`page:place:${place.key}`),
      x: Math.round((place.pin?.x ?? 0) * map.width),
      y: Math.round((place.pin?.y ?? 0) * map.height),
      icon: 'icons/svg/village.svg',
      texture: { src: 'icons/svg/village.svg' },
      iconSize: 48,
      text: place.name,
      fontSize: 28,
    }));
  return {
    _id: context.id('scene:world'),
    name: 'Карта мира',
    folder,
    navigation: true,
    sort: 0,
    width: map.width,
    height: map.height,
    padding: 0,
    background: { src: context.asset(map) },
    grid: { type: 0, size: 100 },
    tokenVision: false,
    fogExploration: false,
    fog: { exploration: false },
    notes,
  };
}

export function battleScenes(context: FoundryContext, folder: string): FoundryDocument[] {
  const { content } = context;
  const figureOf = (key: string) => {
    const hero = content.heroes.find((h) => h.key === key);
    if (hero) return { name: hero.name, figure: hero.figure, size: hero.sheet?.size, linked: true };
    const person = content.people.find((p) => p.key === key);
    if (person)
      return {
        name: person.name,
        figure: person.figure,
        size: person.statBlock?.size,
        linked: true,
      };
    const groupKey = content.groupOf.get(key);
    const group = content.groups.find((g) => g.key === groupKey);
    if (group)
      return { name: group.name, figure: group.figure, size: group.statBlock?.size, linked: false };
    return null;
  };
  return content.encounters.flatMap((encounter, index): FoundryDocument[] => {
    const map = encounter.map;
    if (!map) return [];
    const field = encounter.battlefield;
    const grid = Math.max(MIN_GRID, Math.round(map.width / field.width));
    const width = grid * field.width;
    const height = Math.round((map.height * width) / map.width);
    const tokens = encounter.combatants.flatMap((combatant, i) => {
      const actor = context.actorUuid(combatant.entity);
      const look = figureOf(combatant.entity);
      if (!actor || !look) return [];
      const side = tokenSize(look.size);
      return [
        {
          _id: context.id(`token:${encounter.key}:${String(i)}`),
          name: content.nameOf(combatant.entity),
          actorId: actor.replace(/^Actor\./u, ''),
          actorLink: look.linked,
          x: combatant.position.x * grid,
          y: combatant.position.y * grid,
          width: side,
          height: side,
          disposition: combatant.side === 'party' ? 1 : -1,
          displayName: 20,
          displayBars: 20,
          ...(look.figure ? { texture: { src: context.asset(look.figure) } } : {}),
        },
      ];
    });
    return [
      {
        _id: context.id(`scene:encounter:${encounter.key}`),
        name: `Бой: ${encounter.title}`,
        folder,
        navigation: false,
        sort: (index + 1) * 10,
        width,
        height,
        padding: 0,
        background: { src: context.asset(map) },
        grid: { type: 1, size: grid, units: 'фт.', distance: 5 },
        tokenVision: false,
        fogExploration: false,
        fog: { exploration: false },
        tokens,
      },
    ];
  });
}
