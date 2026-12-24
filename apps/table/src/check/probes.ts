import { relayAvailable } from '../remote/relay.ts';
import {
  browserOf,
  floorMark,
  LIBRARY_BYTES,
  megabytes,
  type Mark,
  type Probe,
  type Role,
} from './verdict.ts';

/**
 * What this browser can do, asked of the browser itself (offline Stage 1670, ADR 0106): each probe
 * tries the thing the table uses — it writes and reads back, opens and closes — rather than
 * trusting the browser's name. Nothing here is kept but the diary's line.
 */
const ALL: readonly Role[] = ['dm', 'tv', 'player'];

const probe = (
  id: string,
  title: string,
  mark: Mark,
  said: string,
  roles: readonly Role[] = ALL,
): Probe => ({ id, title, mark, said, roles: mark === 'info' ? [] : roles });

function browser(): Probe {
  const found = browserOf(navigator.userAgent);
  const mark = floorMark(found);
  const name = found ? `${found.name} ${String(found.version)}` : 'не узнан';
  return probe(
    'browser',
    `Браузер: ${name}`,
    mark,
    mark === 'ok'
      ? 'Не старше, чем нужно столу (Safari 15.4, Chrome 94 и новее).'
      : mark === 'no'
        ? 'Старше, чем нужно столу: страницы могут не открыться или выглядеть сломанными. Обновите систему или браузер.'
        : 'Браузер не узнан. Если страницы ниже открываются, этого достаточно.',
  );
}

function screenSize(): Probe {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const words = `Окно ${String(width)} × ${String(height)}, плотность ×${String(window.devicePixelRatio)}.`;
  return width < 320
    ? probe('screen', 'Экран', 'weak', `${words} Уже 320 точек листу героя тесно.`, ['player'])
    : probe('screen', 'Экран', 'info', words);
}

function storage(): Probe {
  try {
    const key = 'ltw-check';
    localStorage.setItem(key, '1');
    const back = localStorage.getItem(key);
    localStorage.removeItem(key);
    if (back === '1')
      return probe(
        'storage',
        'Память страницы',
        'ok',
        'Книга помнит страницу и бои, лист героя помнит хиты и ячейки.',
      );
  } catch {
    // Said below.
  }
  return probe(
    'storage',
    'Память страницы',
    'no',
    'Браузер не даёт ничего запомнить (частный режим?): закрытая вкладка начнёт всё с начала.',
  );
}

function database(): Promise<Probe> {
  const no = probe(
    'database',
    'Хранилище книг',
    'weak',
    'Книги из файлов и копии стола здесь не сохранятся.',
    ['dm'],
  );
  return new Promise((resolve) => {
    try {
      const open = indexedDB.open('ltw-check');
      open.onerror = () => {
        resolve(no);
      };
      open.onsuccess = () => {
        open.result.close();
        indexedDB.deleteDatabase('ltw-check');
        resolve(
          probe('database', 'Хранилище книг', 'ok', 'Книги из файлов и копии стола сохраняются.', [
            'dm',
          ]),
        );
      };
    } catch {
      resolve(no);
    }
  });
}

async function room(): Promise<Probe> {
  // Safari before 17 has no estimate: the check says so rather than fails.
  const manager = (navigator as { storage?: { estimate?: () => Promise<StorageEstimate> } })
    .storage;
  const estimate = await manager?.estimate?.().catch(() => null);
  const quota = estimate?.quota ?? 0;
  if (!quota)
    return probe('room', 'Место для книг', 'info', 'Браузер не говорит, сколько у него места.');
  const words = `Браузер даёт ${megabytes(quota)}, занято ${megabytes(estimate?.usage ?? 0)}.`;
  return quota >= LIBRARY_BYTES
    ? probe('room', 'Место для книг', 'ok', `${words} Все книги библиотеки без сети поместятся.`, [
        'dm',
      ])
    : probe(
        'room',
        'Место для книг',
        'weak',
        `${words} Все книги библиотеки без сети не поместятся: сохраняйте только те, что будете вести.`,
        ['dm'],
      );
}

function offline(): Probe {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol))
    return probe(
      'offline',
      'Без сети',
      'weak',
      'Страница не сохранится для открытия без интернета: нужна сеть каждый раз.',
    );
  return navigator.serviceWorker.controller
    ? probe('offline', 'Без сети', 'ok', 'Стол сохранён на устройстве и откроется без интернета.')
    : probe(
        'offline',
        'Без сети',
        'ok',
        'Стол сохраняется для открытия без интернета; откройте страницу ещё раз, пока есть сеть.',
      );
}

function dice(): Probe {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) return probe('dice', '3D-кубики', 'ok', 'Кубики катятся с видеокартой.');
  } catch {
    // Said below.
  }
  return probe(
    'dice',
    '3D-кубики',
    'weak',
    'Видеокарта браузеру недоступна: кубики проще, а стол на телевизоре лежит плоско, видом сверху.',
  );
}

function sound(): Probe {
  const audio =
    'AudioContext' in window ||
    'webkitAudioContext' in (window as unknown as Record<string, unknown>);
  return audio
    ? probe('sound', 'Звук', 'ok', 'Звуки кубиков и музыка кампании будут слышны.', ['dm', 'tv'])
    : probe('sound', 'Звук', 'weak', 'Звуков и музыки не будет.', ['dm', 'tv']);
}

function awake(): Probe {
  return 'wakeLock' in navigator
    ? probe('awake', 'Экран не гаснет', 'ok', 'Пока стол открыт, экран не погаснет сам.')
    : probe(
        'awake',
        'Экран не гаснет',
        'weak',
        'Экран может погаснуть посреди игры: отключите автоблокировку в настройках на вечер.',
      );
}

function fullscreen(): Probe {
  const root = document.documentElement as HTMLElement & { webkitRequestFullscreen?: unknown };
  return typeof root.requestFullscreen === 'function' ||
    typeof root.webkitRequestFullscreen === 'function'
    ? probe('fullscreen', 'Во весь экран', 'ok', 'Телевизор покажет стол без рамки браузера.', [
        'tv',
      ])
    : probe(
        'fullscreen',
        'Во весь экран',
        'weak',
        'Телевизор покажет стол в рамке браузера: спрячьте её кнопкой браузера, если она есть.',
        ['tv'],
      );
}

function sameDevice(): Probe {
  return typeof BroadcastChannel === 'undefined'
    ? probe(
        'channel',
        'Второе окно',
        'weak',
        'Окно телевизора на этом же устройстве не услышит книгу: откройте телевизор на другом устройстве по коду.',
        ['dm', 'tv'],
      )
    : probe(
        'channel',
        'Второе окно',
        'ok',
        'Книга и окно телевизора на этом устройстве слышат друг друга.',
        ['dm', 'tv'],
      );
}

/** The relay that brings players' rolls to the book and the book's screen to another device. */
async function relay(): Promise<Probe> {
  if (!relayAvailable() || typeof EventSource === 'undefined')
    return probe(
      'relay',
      'Связь с телефонами',
      'weak',
      'Здесь её нет: броски с телефонов не дойдут до книги, их называют вслух.',
    );
  const stop = new AbortController();
  const timer = window.setTimeout(() => {
    stop.abort();
  }, 5000);
  try {
    const answer = await fetch(`${location.origin}/relay/healthz`, {
      cache: 'no-store',
      signal: stop.signal,
    });
    if (answer.ok)
      return probe(
        'relay',
        'Связь с телефонами',
        'ok',
        'Броски с телефонов дойдут до книги и телевизора.',
      );
  } catch {
    // Said below.
  } finally {
    window.clearTimeout(timer);
  }
  return probe(
    'relay',
    'Связь с телефонами',
    'weak',
    navigator.onLine
      ? 'Сервер бросков не ответил: броски с телефонов не дойдут, их называют вслух.'
      : 'Сейчас нет сети: броски с телефонов называют вслух.',
  );
}

function styles(): Probe {
  const fresh =
    typeof CSS !== 'undefined' &&
    CSS.supports('color', 'color-mix(in srgb, red 50%, blue)') &&
    CSS.supports('selector(:has(a))');
  return fresh
    ? probe('styles', 'Новые стили', 'ok', 'Книга выглядит так, как задумана.', ['dm'])
    : probe(
        'styles',
        'Новые стили',
        'weak',
        'Книга мастера рассчитана на свежий браузер: часть её страниц будет проще. Карточке и телевизору хватает и этого.',
        ['dm'],
      );
}

function touch(): Probe {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return probe(
    'touch',
    'Управление',
    'info',
    coarse ? 'Пальцем (сенсорный экран).' : 'Мышью или пультом.',
  );
}

/** Every probe, in the order the page lists them. */
export async function probeAll(): Promise<Probe[]> {
  const [base, rooms, link] = await Promise.all([database(), room(), relay()]);
  return [
    browser(),
    storage(),
    offline(),
    link,
    dice(),
    awake(),
    sound(),
    fullscreen(),
    sameDevice(),
    base,
    rooms,
    styles(),
    screenSize(),
    touch(),
  ];
}
