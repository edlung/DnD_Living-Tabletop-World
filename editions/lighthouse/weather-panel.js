// A separate dialog keeps the underlying map, turn or calendar in place.
(() => {
  const r = window.WeatherRules,
    view = window.WeatherView,
    form = window.WeatherEditor;
  let source, drafts, board;
  function showSight() {
    if (board?.sight?.ray && source)
      window.SightView.refresh(
        document.querySelector('#cast-preview'),
        board,
        r.current(source().read()),
      );
  }
  window.addEventListener('inventory-change', showSight);
  function battle(frame) {
    board = frame?.kind === 'battle' ? frame : null;
    showSight();
    window.dispatchEvent(new Event('weather-field'));
  }
  const key = 'weather';
  const pending = () =>
    drafts?.size
      ? [
          {
            label: 'Погода и условия',
            edit: () => {
              document.getElementById('panel').close();
              open();
            },
          },
        ]
      : [];
  function connect(name, get) {
    source = get;
    drafts = window.TableDrafts.create(name, form.valid);
  }
  function open(kind) {
    if (document.querySelector('dialog.wx[open]')) return;
    const io = source();
    const dialog = document.createElement('dialog');
    dialog.className = 'wx';
    dialog.setAttribute('aria-labelledby', 'wx-title');
    dialog.innerHTML = `<header><h2 id="wx-title">Погода и условия</h2><button data-wx-close aria-label="Закрыть">×</button></header><div class="wx-body"><div role="status" data-wx-status></div><div data-wx-main></div></div>`;
    document.body.append(dialog);
    const $ = (s) => dialog.querySelector(s),
      main = $('[data-wx-main]'),
      notice = $('[data-wx-status]');
    let data = io.read(),
      editor,
      busy = false,
      message = '',
      minutes = '60';
    function state() {
      notice.textContent = !data
        ? 'Данные недоступны. Проверьте связь или сохранение.'
        : busy
          ? 'Сохраняем…'
          : !io.ready()
            ? 'Нет связи с книгой. Условия могли измениться.'
            : message;
      if (editor) editor(busy);
    }
    function preview() {
      const out = $('[data-wx-arrival]');
      if (!out) return;
      const result = view.estimate(data, Number(minutes));
      out.innerHTML = result.html;
      const button = $('[data-wx-travel]');
      if (button) button.disabled = !!(busy || !io.ready() || !result.at);
    }
    function measure(name) {
      const area = $('.wx-range');
      if (!area) return;
      view.range(area, board, io, r.current(data), name ?? area.dataset.origin);
    }
    const fieldChanged = () => measure();
    function draw(reset = true) {
      const origin = $('.wx-range')?.dataset.origin;
      const top = dialog.scrollTop,
        history = $('details')?.open;
      const focused = document.activeElement === $('[data-wx-minutes]');
      editor = null;
      main.innerHTML = data ? view.dashboard(data, io, kind === 'battle') : '';
      measure(origin);
      const input = $('[data-wx-minutes]');
      if (input) {
        input.value = minutes;
        input.oninput = () => {
          minutes = input.value;
          preview();
        };
        preview();
        if (!reset && focused) input.focus({ preventScroll: true });
      }
      if (history && !reset && $('details')) $('details').open = true;
      state();
      dialog.scrollTop = reset ? 0 : top;
    }
    function keep(draft) {
      drafts.set(key, structuredClone(draft));
    }
    function edit(draft) {
      editor = form.open(main, io, draft, {
        send,
        keep,
        replace: (d) => {
          keep(d);
          edit(d);
        },
        cancel: () => {
          drafts.delete(key);
          message = '';
          draw();
        },
      });
      state();
      dialog.scrollTop = 0;
    }
    async function send(c) {
      if (busy || !io.ready() || !io.manage) return;
      busy = true;
      message = '';
      state();
      const error = await io.send(c);
      busy = false;
      data = io.read();
      if (error) {
        message = window.TradeRules.errors[error] ?? r.errors.weatherInput;
        if (editor) state();
        else draw();
        dialog.scrollTop = 0;
        return;
      }
      if (c.op === 'set') drafts.delete(key);
      message =
        c.op === 'travel'
          ? 'Часы переведены. Положение группы на карте не изменилось.'
          : io.local
            ? 'Условия сохранены на листе.'
            : 'Условия доступны команде.';
      draw();
    }
    function travel() {
      const n = Number(minutes),
        { at, due } = view.estimate(data, n);
      if (!at) return;
      const clock = window.CalendarRules.clock(data),
        t = window.CalendarTime;
      const crossed = due.length
        ? '\nПо пути · ' +
          due.length +
          '\n' +
          due
            .slice(0, 3)
            .map((x) => t.stamp(x.at) + ' · ' + x.title.slice(0, 75))
            .join('\n')
        : '';
      if (
        window.confirm(
          'Перевести игровые часы?\n' +
            t.stamp(clock.now) +
            ' → ' +
            t.stamp(at) +
            crossed +
            '\nМаршрут, задания и события останутся без изменений.',
        )
      ) {
        void send({
          type: 'weather',
          op: 'travel',
          rev: data.weather.seq,
          tick: clock.tick,
          clock: clock.seq,
          quests: data.seq,
          minutes: n,
        });
      }
    }
    main.onclick = (e) => {
      const button = e.target.closest('button');
      if (!button || button.disabled || busy || editor || !data) return;
      const k = button.dataset;
      if (k.wxBase) {
        minutes = k.wxBase;
        $('[data-wx-minutes]').value = minutes;
        preview();
        return;
      }
      if (!io.manage) return;
      if ('wxTravel' in k) return travel();
      if ('wxEdit' in k || k.wxCopy) {
        message = '';
        const d = form.start(data, io, Number(k.wxCopy) || 0);
        if (k.wxCopy) keep(d);
        edit(d);
      }
    };
    const stamp = (d) => [d?.seq, d?.weather?.seq, d?.clock?.seq].join('/');
    function refresh() {
      if (!dialog.open) return;
      const incoming = io.read(),
        changed = stamp(incoming) !== stamp(data);
      data = incoming;
      if (changed && !busy) message = '';
      if (editor || busy) state();
      else if (changed) draw(false);
      else {
        state();
        preview();
      }
    }
    window.addEventListener('weather-field', fieldChanged);
    window.addEventListener('inventory-change', refresh);
    dialog.onclose = () => {
      window.removeEventListener('weather-field', fieldChanged);
      window.removeEventListener('inventory-change', refresh);
      dialog.remove();
    };
    dialog.onkeydown = (e) => e.stopPropagation();
    $('[data-wx-close]').onclick = () => dialog.close();
    dialog.showModal();
    const saved = drafts.get(key);
    if (data && io.manage && saved && saved.local === !!io.local) {
      message = 'Открыт черновик погоды.';
      edit(structuredClone(saved));
    } else draw();
  }
  class WeatherLink extends HTMLElement {
    connectedCallback() {
      this.innerHTML =
        '<button class="wx-link" type="button" data-wx-open aria-haspopup="dialog" aria-live="polite"></button>';
      this.firstChild.onclick = (e) => {
        e.stopPropagation();
        open(this.dataset.kind);
      };
      this.refresh = () => {
        if (this.isConnected && source) view.link(this.firstChild, this.dataset.kind, source());
      };
      window.addEventListener('inventory-change', this.refresh);
      this.refresh();
    }
    disconnectedCallback() {
      window.removeEventListener('inventory-change', this.refresh);
    }
  }
  customElements.define('weather-link', WeatherLink);
  window.WeatherPanel = { connect, pending, open, battle, showSight };
})();
