// Public, stand-alone rehearsal. No access to campaign material, saves or the TV.
(() => {
  const { panel, el, esc, signed } = window.AtTable;
  const dice = window.TableRolls;
  const heroes = window.LighthouseHeroes;
  const approaches = {
    wis: [
      'Прислушаться к звону в тумане',
      'Вы различили, как огонёк отвечает на звон колокольчика.',
    ],
    dex: ['Поймать огонёк бумажным сачком', 'Вы вернули огонёк в фонарь одним ловким движением.'],
    cha: ['Спеть огоньку знакомую песню', 'Огонёк подлетел на голос и согрел вам ладони.'],
  };
  function open(master, back) {
    let actor, skill, roll, choice;
    function step(n, title, content) {
      const d = panel(
        'Пробная партия',
        `<section class="ledger rehearsal">
       <span class="fine">${master ? 'Ведущий' : 'Игрок'} · ${n} из 6</span>
       <progress max="6" value="${n}" aria-label="Ход обучения"></progress>
       <h3>${esc(title)}</h3>${content}
       <p class="lesson-tip">Тренировка проходит отдельно от партии. Изменений в книге и листах не будет.</p>
       <button class="paper-action" data-exit-lesson>Выйти из обучения</button></section>`,
      );
      d.scrollTop = 0;
      d.querySelector('[data-exit-lesson]').onclick = back;
      return d;
    }
    function choose() {
      const d = step(
        1,
        'Огонёк ищет дом',
        `<p>На рассвете фонарь у причала пуст. В тумане дрожит крохотная золотая искра. Ещё немного, и отплывёт почтовая лодка.</p>
       <p>${master ? 'Прочитайте это вслух. Дайте каждому выбрать героя и назвать намерение. Сейчас вы попробуете обе роли.' : 'Выберите, кем вы хотите сыграть. Представьтесь и расскажите, зачем вы пришли на причал.'}</p>
       ${Object.entries(heroes)
         .map(
           ([id, h]) =>
             `<button class="subtle" data-practice-hero="${id}"><img src="art/portrait-${id}.webp" alt="">${esc(h.name)} · ${esc(h.role)}</button>`,
         )
         .join('')}`,
      );
      d.querySelectorAll('[data-practice-hero]').forEach(
        (b) =>
          (b.onclick = () => {
            actor = b.dataset.practiceHero;
            plan();
          }),
      );
    }
    function plan() {
      const d = step(
        2,
        'Как вернуть свет?',
        `<p>${esc(heroes[actor].name)} замечает искру у самой воды. ${master ? 'Спросите «Что ты делаешь?» Подберите характеристику под ответ.' : 'Сначала опишите действие. Можно предложить мастеру и свой вариант.'}</p>
       ${Object.entries(approaches)
         .map(
           ([key, [label]]) =>
             `<button class="subtle" data-plan="${key}">${label} · ${dice.abilities[key]} ${signed(dice.bonus(window.GrowthStats.current(actor), key))}</button>`,
         )
         .join('')}`,
      );
      d.querySelectorAll('[data-plan]').forEach(
        (b) =>
          (b.onclick = () => {
            skill = b.dataset.plan;
            visibility();
          }),
      );
    }
    function visibility() {
      const d = step(
        3,
        'Что увидят остальные?',
        `<p>${master ? 'В книге можно готовить кадр, пока на ТВ остаётся предыдущая сцена. Чем можно поделиться?' : 'Мастер попросил назвать итог лично. Как бросить, чтобы число не попало на ТВ?'}</p>
       <button class="subtle" data-wrong>${master ? 'Развернуть на ТВ книгу с подсказками' : 'Выбрать «Всем на ТВ»'}</button>
       <button class="subtle" data-right>${master ? 'Проверить кадр и нажать «Показать на ТВ»' : 'Оставить «Только я»'}</button>
       <p role="status"></p>`,
      );
      d.querySelector('[data-wrong]').onclick = () => {
        d.querySelector('[role=status]').textContent =
          'Так можно раскрыть лишнее. Выберите другой вариант.';
      };
      d.querySelector('[data-right]').onclick = throwDie;
    }
    function throwDie() {
      const bonus = dice.bonus(window.GrowthStats.current(actor), skill);
      const d = step(
        4,
        'Одна проверка',
        `<p>${esc(approaches[skill][0])} · d20 ${signed(bonus)}. Учебная цель — 10. Бонус прибавится автоматически.</p>
       <p>Закройте итог, чтобы продолжить. В основной партии назовите мастеру сумму. Повторный бросок не нужен.</p>
       <button class="solid" data-rehearse-roll>Бросить лично</button>`,
      );
      d.querySelector('[data-rehearse-roll]').onclick = () => {
        roll = dice.create(actor, 20, 1, bonus, skill);
        d.close();
        el('throw').addEventListener('throw-end', resolve, { once: true });
        void dice.play(roll, { practice: true });
      };
    }
    function resolve() {
      const total = roll.faces[0] + roll.modifier;
      const d = step(
        5,
        total >= 10 ? 'Искра вернулась' : 'Помощь с лодки',
        `<p>${roll.faces[0]} ${signed(roll.modifier)} = ${total} · цель 10.</p>
       <p>${total >= 10 ? esc(approaches[skill][1]) : 'Искру уносит за пирс. Почтальон подхватывает её шапкой, но лодка задерживается. Договоритесь, кто поможет с письмами.'}</p>
       <p>Даже если результат ниже цели, история продолжается. Решите вместе, кому сейчас нужнее свет.</p>
       <button class="subtle" data-compass="boat">Провести лодку сквозь туман</button>
       <button class="subtle" data-compass="shore">Оставить свет на причале для всех</button>`,
      );
      d.querySelectorAll('[data-compass]').forEach(
        (b) =>
          (b.onclick = () => {
            choice = b.dataset.compass;
            finish();
          }),
      );
    }
    function finish() {
      const ending =
        choice === 'boat'
          ? 'Письма пришли вовремя. У пустого причала жители поставили цепочку свечей.'
          : 'В гавани встретили всех путников. Лодка дождалась рассвета и ушла позже.';
      const d = step(
        6,
        'Первая открытка',
        `<p>${esc(ending)}</p>
       <p>${master ? 'Запишите выбор команды в решении сцены. Отметьте сыгранный исход, а перед перерывом выберите сцену продолжения в «Вечерах и делах».' : 'Расскажите, что запомнил ваш герой. В «Рюкзаке и заметках» можно записать обещание и отметить оставшиеся вещи.'}</p>
       <button class="solid" data-complete>К игре</button>
       <button class="paper-action" data-again>Попробовать другой путь</button>`,
      );
      d.querySelector('[data-complete]').onclick = back;
      d.querySelector('[data-again]').onclick = choose;
    }
    choose();
  }
  window.TableRehearsal = { open };
})();
