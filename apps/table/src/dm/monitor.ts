import { setRehearsal, rehearsing } from './rehearsal.ts';
import { eveningOn, journalOf } from './journal.ts';
import type { Campaign } from '../data.ts';
import { h, icon, must } from '../html.ts';
import {
  current,
  onBeat,
  onRoll,
  onState,
  openTvWindow,
  show,
  tvAnswers,
  type TvState,
} from '../link.ts';
import { renderView, viewLabel } from '../tv/views.ts';
import { AMBIENCES, AMBIENCE_WORD } from '../ambience/kinds.ts';
import { bindFarTv, openFarTv } from './tv-remote.ts';

/**
 * The TV in the corner of the DM's book: a live miniature of what the table sees, whether a TV
 * window answers, and the ways to open one — a second window (dragged to the TV, or placed on it
 * where the browser knows the screens) or the TV in this tab.
 */
export function monitorMarkup(): string {
  return h`<div class="monitor">
    <button type="button" class="monitor-screen" data-monitor="menu" aria-haspopup="true" aria-expanded="false" aria-label="Телевизор: что видит стол">
      <span class="monitor-tv tv"></span><span class="monitor-roll" hidden></span>
    </button>
    <span class="monitor-phones" role="status" hidden><i></i>${icon('people')}<b></b></span>
    <div class="monitor-text"><span class="monitor-status"><i></i><span>Телевизор</span></span><span class="monitor-label"></span></div>
    <div class="monitor-menu" hidden>
      <p class="monitor-help"></p>
      <p class="monitor-help monitor-phones-help" hidden></p>
      <button type="button" data-monitor="practice" aria-pressed="false">${icon('tv')}<span>Репетиция показа</span></button>
      <button type="button" data-monitor="window">${icon('tv')}<span>Открыть окно телевизора</span></button>
      <button type="button" data-monitor="here">${icon('full')}<span>Телевизор в этой вкладке</span></button>
      <button type="button" data-monitor="far">${icon('cast')}<span>Телевизор на другом устройстве</span></button>
      <hr />
      <button type="button" data-monitor="cover">${icon('book')}<span>Заставка кампании</span></button>
      <button type="button" data-monitor="map">${icon('map')}<span>Карта мира</span></button>
      <button type="button" data-monitor="black">${icon('moon')}<span>Погасить экран</span></button>
      <button type="button" data-monitor="uncall">${icon('close')}<span>Убрать вызов к броску</span></button>
      <hr />
      <button type="button" data-monitor="close" data-act="rest-all">${icon('moon')}<span>Объявить отдых</span></button>
      <hr />
      <p class="monitor-help">Звук стола: играет с этого устройства, через телевизор, если звук идёт на него.</p>
      <div class="room-sounds" role="group" aria-label="Звук стола">
        <button type="button" data-act="ambience" data-arg="" aria-pressed="true">${icon('mute')}<span>Тишина</span></button>
        ${AMBIENCES.map((a) => h`<button type="button" data-act="ambience" data-arg="${a}" aria-pressed="false">${icon('sound')}<span>${AMBIENCE_WORD[a]}</span></button>`)}
      </div>
    </div>
  </div>`.text;
}

export interface MonitorHooks {
  readonly here: () => string | null;
  readonly openHere: () => void;
  readonly toast: (text: string, action?: { label: string; run: () => void }) => void;
}

export function bindMonitor(
  root: HTMLElement,
  campaign: Campaign,
  hooks: MonitorHooks,
): () => void {
  const screen = must<HTMLElement>(root, '.monitor-tv');
  const label = must<HTMLElement>(root, '.monitor-label');
  const menu = must<HTMLElement>(root, '.monitor-menu');
  const opener = must<HTMLElement>(root, '[data-monitor="menu"]');
  const rollBox = must<HTMLElement>(root, '.monitor-roll');
  const help = must<HTMLElement>(root, '.monitor-help');
  let rollTimer = 0;

  const paint = (state: TvState | null) => {
    const view = state && state.campaign === campaign.id ? state.view : { kind: 'cover' as const };
    screen.innerHTML = renderView(campaign, view).text;
    label.textContent = viewLabel(campaign, view);
  };
  const status = () => {
    const alive = tvAnswers(campaign.id);
    root.classList.toggle('is-live', alive);
    help.textContent = alive
      ? 'Окно телевизора открыто и показывает то, что вы выводите.'
      : 'Окно телевизора не открыто. Откройте его здесь, или эту же страницу во второй вкладке с выбором «Телевизор».';
  };
  // A TV on another device hears the book while the DM has it on (offline Stage 1500).
  let stopFar = bindFarTv(campaign);
  paint(current(campaign.id));
  status();
  const timer = window.setInterval(status, 2000);

  const box = opener.closest<HTMLElement>('.monitor') ?? root;
  const close = () => {
    menu.hidden = true;
    opener.setAttribute('aria-expanded', 'false');
  };
  const onClick = (event: MouseEvent) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-monitor]');
    if (!button) {
      // A press anywhere but the miniature and its menu closes the menu.
      if (!menu.hidden && !box.contains(event.target as Node)) close();
      return;
    }
    const what = button.dataset['monitor'];
    if (what === 'practice') {
      const on = !rehearsing(campaign.id);
      setRehearsal(campaign.id, on);
      hooks.toast(
        on
          ? 'Репетиция ТВ. Показы не начнут вечер и не попадут в журнал. Начало игры отключит репетицию.'
          : 'Репетиция окончена. Показы снова записываются.',
      );
      close();
      return;
    }
    if (what === 'menu') {
      const practice = must<HTMLButtonElement>(menu, '[data-monitor="practice"]');
      practice.hidden = eveningOn(journalOf(campaign));
      practice.setAttribute('aria-pressed', String(rehearsing(campaign.id)));
      must<HTMLElement>(practice, 'span').textContent = rehearsing(campaign.id)
        ? 'Завершить репетицию'
        : 'Репетиция показа';
      menu.hidden = !menu.hidden;
      opener.setAttribute('aria-expanded', String(!menu.hidden));
      status();
      return;
    }
    close();
    if (what === 'window') {
      void openTvWindow(campaign.id).then((opened) => {
        if (!opened) {
          hooks.toast(
            'Браузер не открыл второе окно. Откройте эту страницу в новой вкладке и выберите «Телевизор» — или смотрите здесь.',
            {
              label: 'Телевизор здесь',
              run: hooks.openHere,
            },
          );
        }
      });
    } else if (what === 'here') {
      hooks.openHere();
    } else if (what === 'far') {
      openFarTv(root, campaign, () => {
        stopFar();
        stopFar = bindFarTv(campaign);
      });
    } else if (what === 'cover') {
      show(campaign.id, { kind: 'cover' });
    } else if (what === 'map') {
      show(campaign.id, { kind: 'map', here: hooks.here() });
    } else if (what === 'black') {
      show(campaign.id, { kind: 'black' });
    } else if (what === 'uncall') {
      const state = current(campaign.id);
      if (state) show(campaign.id, state.view, null);
    }
  };
  document.addEventListener('click', onClick);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !menu.hidden) {
      close();
      opener.focus();
    }
  };
  document.addEventListener('keydown', onKey);
  const offState = onState(campaign.id, (state) => {
    paint(state);
  });
  const offBeat = onBeat(campaign.id, status);
  const offRoll = onRoll(campaign.id, (roll) => {
    window.clearTimeout(rollTimer);
    rollBox.textContent = String(roll.result.total);
    rollBox.hidden = false;
    rollTimer = window.setTimeout(() => {
      rollBox.hidden = true;
    }, 7000);
  });
  return () => {
    window.clearInterval(timer);
    window.clearTimeout(rollTimer);
    stopFar();
    document.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    offState();
    offBeat();
    offRoll();
  };
}
