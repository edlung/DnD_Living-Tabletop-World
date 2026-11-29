import { slugFile, type ExportContent, type ExportPicture } from './content.ts';
import type { ZipEntry } from './zip.ts';

/**
 * A library campaign's maps and figures for any VTT (docs/adr/0076-campaign-export.md §1): each
 * battle map in the Universal VTT format (`.dd2vtt`, format 0.3: the map as a PNG and its grid, no
 * walls or lights) and as a picture, each figure as a picture, the world map, and a README with
 * every map's grid for the VTTs that are set up by hand.
 */
export interface MapGrid {
  readonly picture: ExportPicture;
  readonly name: string;
  /** Squares across and down. */
  readonly across: number;
  readonly down: number;
  readonly pixels: number;
}

/** Each battle map with the grid of its place's first encounter; a map with no encounter has none. */
export function mapGrids(content: ExportContent): MapGrid[] {
  return content.places.flatMap((place): MapGrid[] => {
    const map = place.battleMap;
    const encounter = content.encounters.find((e) => e.location === place.key);
    if (!map || !encounter) return [];
    const across = encounter.battlefield.width;
    const pixels = Math.max(1, Math.round(map.width / across));
    return [
      {
        picture: map,
        name: place.name,
        across,
        down: Math.max(1, Math.round(map.height / pixels)),
        pixels,
      },
    ];
  });
}

export function universalVtt(grid: MapGrid): string {
  const png = grid.picture.png;
  if (!png) throw new Error(`${grid.picture.file}: no PNG for Universal VTT`);
  return JSON.stringify({
    format: 0.3,
    resolution: {
      map_origin: { x: 0, y: 0 },
      map_size: { x: grid.across, y: grid.down },
      pixels_per_grid: grid.pixels,
    },
    line_of_sight: [],
    objects_line_of_sight: [],
    portals: [],
    environment: { baked_lighting: true, ambient_light: 'ffffffff' },
    lights: [],
    image: Buffer.from(png).toString('base64'),
  });
}

export function vttFiles(content: ExportContent): ZipEntry[] {
  const { campaign, variant } = content.source;
  const root = slugFile(`${campaign.title} ${variant.label} карты`, `${campaign.id}-maps`);
  const out: ZipEntry[] = [];
  const grids = mapGrids(content);
  const named = new Set<string>();
  const unique = (name: string) => {
    let file = name;
    for (let n = 2; named.has(file); n += 1) file = `${name}-${String(n)}`;
    named.add(file);
    return file;
  };
  const rows: string[] = [];
  for (const grid of grids) {
    const file = unique(slugFile(grid.name, grid.picture.file.replace(/\.webp$/u, '')));
    out.push({ path: `${root}/Поля-боя/${file}.dd2vtt`, data: universalVtt(grid) });
    out.push({ path: `${root}/Поля-боя/${file}.webp`, data: grid.picture.bytes });
    rows.push(
      `| ${grid.name} | \`${file}\` | ${String(grid.across)} × ${String(grid.down)} | ${String(grid.pixels)} |`,
    );
  }
  const figures = [
    ...content.heroes.map((h) => ({ name: h.name, picture: h.figure })),
    ...content.people.map((p) => ({ name: p.name, picture: p.figure })),
    ...content.groups.map((g) => ({ name: g.name, picture: g.figure })),
  ];
  const tokenNames = new Set<string>();
  for (const { name, picture } of figures) {
    if (!picture || tokenNames.has(picture.file)) continue;
    tokenNames.add(picture.file);
    out.push({
      path: `${root}/Фишки/${unique(slugFile(name, picture.file))}.webp`,
      data: picture.bytes,
    });
  }
  if (content.worldMap) out.push({ path: `${root}/Карта-мира.webp`, data: content.worldMap.bytes });
  out.unshift({
    path: `${root}/README.md`,
    data: [
      `# ${campaign.title} — карты и фишки`,
      '',
      `Поля боя и фишки кампании «Живого стола» для ${String(variant.players)} игроков. Одна клетка — 5 футов.`,
      '',
      '| Поле боя | Файл | Клеток | Пикселей на клетку |',
      '| --- | --- | --- | --- |',
      ...rows,
      '',
      '## Как загрузить',
      '',
      '- **Foundry VTT:** проще взять модуль кампании — в нём поля боя уже с фишками. Отдельные карты — файлы `.dd2vtt` через модуль Universal Battlemap Importer.',
      '- **Fantasy Grounds Unity, Arkenforge, EncounterPlus и другие с поддержкой Universal VTT:** импортируйте файлы `.dd2vtt` — сетка придёт вместе с картой.',
      '- **Roll20:** загрузите `.webp` карту на страницу и задайте размер страницы по столбцу «Клеток»; фишки — из папки `Фишки`.',
      '- **Owlbear Rodeo:** добавьте карту и укажите сетку по столбцу «Клеток»; фишки — из папки `Фишки`.',
      '',
      'В Universal VTT нет стен и света: карты — картинки с сеткой.',
      '',
    ].join('\n'),
  });
  return out;
}
