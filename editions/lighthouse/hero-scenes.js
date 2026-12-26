// Private story seeds, journal references and chapter XII callbacks stay in the book.
(() => {
  const { esc } = window.AtTable;
  const { paths, move } = window.PathStories;
  const { current, ids, names, summary, label } = window.HeroPaths;
  const beginnings = {
    finn: 'Между двумя домами на верёвке ездит жестяная кружка. В ней записка «Приходи в гости». Положи между домами пуговицу. Один сосед просит мост к вечеру, другой хочет научиться строить сам. Кому Финн ответит первым?',
    tess: 'На ленте затянут незнакомый узелок. Такая же петля на сумке у ребёнка, который ищет дорогу домой. Ветер уже заметает короткую тропу. Попроси Тэс показать, поведёт ли она ребёнка по старой дороге или отправится проверить новую.',
    asya: 'Из мешочка проклюнулся росток. На единственном солнечном месте кто-то оставил маленький стул. К вечеру вернётся его хозяин. Где окажутся стул и росток?',
  };
  const threads = {
    bridge: [
      'Кружка вернулась с горстью муки. У одного дома пекут хлеб, второй просит пропустить тележку. Сыграйте пробу моста до первой поездки.',
      'В кружке новый чертёж, а вместо подписи вмятина от пуговицы. Неизвестный мастер хочет продлить мост ещё на один дом. Что Финн позволит изменить?',
      'Предложи передать в кружке ломоть ещё тёплого хлеба. Какая часть чертежа изменилась в руках следующего строителя?',
    ],
    teach: [
      'Сосед приносит кружку с новой ручкой. Она качается. Спроси, как Финн подскажет, где искать ошибку, оставив кружку у соседа.',
      'Теперь сосед зовёт Финна учиться. Он придумал способ передавать кружку по кругу, чтобы гости могли знакомиться. Какой урок Финн примет первым?',
      'Кто теперь собирает соседей у двух домов и чему Финн научился за общим столом?',
    ],
    trail: [
      'Второй узелок завязан обратной стороной. Если смотреть из дома ребёнка, две знакомые крыши складываются в стрелку. Дай Тэс проверить, куда она указывает.',
      'В пустом уголке карты ребёнок рисует лестницу. Тэс оставит здесь своё имя, два имени или место для третьего?',
      'Попроси нарисовать на карте две крошечные крыши. Кто нашёл продолжение дороги за их краем?',
    ],
    guide: [
      'Ребёнок узнал дорогу, но боится потерять её в сумерках. Предложи Тэс дать ему первый конец ленты. Что будет знаком возвращения?',
      'Однажды ленту протягивают самой Тэс. Как она покажет, что готова идти за другим проводником?',
      'Кто завяжет на ленте узелок для гостя, который захочет уйти пораньше?',
    ],
    garden: [
      'Владелец стула приносит пустую лейку. Рядом с ростком сухо, а одна ножка стула мокрая. Позволь Асе отыскать воду по живым следам.',
      'На стуле появился конверт с нарисованным цветком. В нём просят семян для двора, куда редко попадает солнце. Что Ася пошлёт вместе с ними?',
      'Попроси заглянуть во двор, где редко бывает солнце. Что здесь впервые расцвело и кто заметил это первым?',
    ],
    welcome: [
      'Владелец стула ждёт за калиткой, хотя она открыта. «А если я захочу побыть здесь один?» Кто уступит место и как даст знать, что можно вернуться?',
      'На спинке стула висит второй ключ. Чья-то рука вырезала рядом слово «гость». Кому Ася позволит встречать людей по-своему?',
      'Предложи поставить стул у калитки. Как гость, которому когда-то уступили место, встречает нового соседа?',
    ],
  };
  const involved = (id, d) =>
    Object.entries(d.pairs).filter(([key]) => key.split('-').includes(id));
  function prompt(id, h) {
    if (!h?.chosen) return beginnings[id];
    const thread = threads[h.chosen];
    return thread[h.gift ? 2 : h.use ? 1 : 0];
  }
  function hook(id, h) {
    return `<details class="path-hook" data-path-hook open><summary>Сцена на выбор мастера</summary>
      <p>${prompt(id, h)}</p><small>Если эта история подходит, вплетите её в остановку или сыграйте между главами. Сперва спросите героя, что произошло.</small></details>`;
  }
  function invite(id) {
    const d = current();
    const h = d.heroes[id];
    const last =
      h?.gift ?? h?.use ?? (h?.chosen ? h.proofs[h.chosen] : Object.values(h?.proofs ?? {}).at(-1));
    const active = last || involved(id, d).length;
    return `${last ? `<p><b>${esc(label(last.scene))}</b> · ${esc(last.text)}</p>` : ''}
      <button class="paper-action" data-follow="${id}">${active ? esc(summary(id, d)) : 'Открыть личную историю'}</button>`;
  }
  function postcard(id) {
    if (!ids.includes(id)) return '';
    const d = current();
    const h = d.heroes[id];
    const line = h?.chosen ? paths[id][h.chosen] : null;
    const stories = Object.entries(h?.proofs ?? {}).map(
      ([k, v]) =>
        `<p><b>${h.chosen === k ? paths[id][k].title : 'Поступок'}</b> · ${esc(v.text)}</p>`,
    );
    if (h?.use) stories.push(`<p><b>${line.skill}</b> · ${esc(h.use.text)}</p>`);
    if (h?.gift) stories.push(`<p><b>Кому передан опыт</b> · ${esc(h.gift.text)}</p>`);
    for (const [key, p] of involved(id, d)) {
      stories.push(`<p><b>${names(key)}</b> · ${esc(p.pact.text)}</p>`);
      if (p.strain) stories.push(`<p>Что помешало · ${esc(p.strain.text)}</p>`);
      if (p.kept)
        stories.push(
          `<p>${p.strain ? 'Как исправили' : 'Слово сдержано'} · ${esc(p.kept.text)}</p>`,
        );
      if (p.use) stories.push(`<p>${move(key, p).title} · ${esc(p.use.text)}</p>`);
      if (!p.kept) stories.push('<p>Хотите ли вы оставить этот уговор в силе?</p>');
    }
    if (line)
      stories.push(
        `<p class="offer">${h.gift ? threads[h.chosen][2] : h.use ? line.gift : 'Когда ещё пригодится «' + line.skill + '»?'}</p>`,
      );
    return stories.join('');
  }
  function recall(id, index) {
    const f = window.Lantern.pages[index];
    const choices = [window.TableReading.decision(f.page)];
    const data = window.TableWorld.current();
    for (const { conflict, id: key } of window.TableWorld.entries()) {
      const v = data.played[key];
      if (!conflict && v?.actor === id && v.at === index) choices.push(v.note);
    }
    const c = window.TableCouncil.saved();
    if (f.chapter.number === 11 && c && window.TableCouncil.status(c) === 'closed')
      choices.push(...c.actions.filter((a) => a.actor === id).map((a) => a.text));
    return [...new Set(choices.filter((t) => t?.trim()))];
  }
  // Opportunities are place-based. A visit never proves a deed or spends a move.
  const opportunities = {
    garden: {
      orchard:
        'Пусть Ася сравнит два дерева по обе стороны канавки. На каком берегу корни ещё влажные?',
      observatory:
        'У живого причала предложи сравнить новые побеги с линией воды. Что сдвинулось недавно?',
      winter: 'Если в комнате сохранился хоть один росток, покажи, откуда к нему тянется тепло.',
    },
    welcome: {
      library:
        'Предложи выслушать рассказ о шторме без второго рассказчика. Что иначе осталось бы за полями?',
      bells: 'Если чей-то голос теряется за звоном, предложи короткую встречу в тишине.',
      council: 'Когда стулья займут, оглянитесь. С кем ещё можно поговорить без слушателей?',
    },
    trail: {
      'first-flight': 'Покажи две крыши сквозь облака. Чем придётся заплатить за обход ветра?',
      market:
        'На виду два выхода с рынка. Предложи сравнить путь между прилавками и дорогу по крышам.',
      observatory:
        'Путь к дворцу пока есть только на снимке. Предложи назвать две точки по дороге до того, как бросят на весь маршрут.',
    },
    guide: {
      library: 'До прихода воды спроси, где оставить ленту для обратного пути.',
      market: 'Что из отмеченного лентой остаётся на месте, когда отражение запаздывает?',
      lighthouse:
        'До первого счёта предложи назвать последнюю безопасную площадку, куда двое смогут вернуться.',
    },
    bridge: {
      forge: 'Пусть Финн покажет на модели, где мостик примет первый груз.',
      observatory:
        'Как соединить причал с бортом, если к тому времени, как вы закончите, опора сдвинется?',
      lighthouse:
        'Перемычка ложится на его старое крепление. Предложи показать на модели слабое место до того, как затянут болты.',
    },
    teach: {
      'first-flight': 'Если крепление полки подведёт, кто готов переделать его вместе с Финном?',
      forge: 'После первой неудачной починки дай ученику предложить другой способ сборки.',
      lighthouse:
        'Крепление у стрелки дрожит. Сможет ли другой герой затянуть его по подсказке Финна?',
    },
    'asya-finn': {
      orchard:
        'Есть ли корень, который поможет перебраться через канавку, если его бережно обвязать?',
      observatory: 'Может ли живая опора причала поддержать ещё одного путника?',
    },
    'asya-tess': {
      market: 'Как передать весть среди торговых рядов, если метки заметят и другие?',
      observatory: 'Можно ли оставить на причале весть адресату, который всё время в пути?',
      bells: 'Могут ли лента и лепестки заменить один из сигналов для знакомого адресата?',
    },
    'finn-tess': {
      forge: 'Когда проба закончена, кому на другом краю мастерской понадобится ваш мостик?',
      lighthouse: 'Если разобрать переход за спиной, кто успеет пройти по нему на новом месте?',
    },
  };
  function moves(frame) {
    const d = current();
    const rows = [];
    const add = (key, id, title, other = '', revised = false) => {
      const line = opportunities[key][frame.chapter.key];
      if (!line) return;
      rows.push(
        `<article class="ripple"><p>${revised ? 'Вспомните, как вы изменили уговор. Здесь может пригодиться ваш новый ход.' : line}</p><button class="paper-action" data-move="${key}" data-actor-path="${id}" data-partner="${other}">${title}</button></article>`,
      );
    };
    for (const [id, h] of Object.entries(d.heroes)) {
      if (!h.chosen || (h.use && !h.gift)) continue;
      const path = paths[id][h.chosen];
      if (h.gift) {
        if (opportunities[h.chosen][frame.chapter.key])
          rows.push(
            `<article class="ripple"><b>${window.HeroPaths.short(id)} · ${path.title}</b><p>${path.echo}</p></article>`,
          );
      } else add(h.chosen, id, window.HeroPaths.short(id) + ' · ' + path.skill);
    }
    for (const [key, p] of Object.entries(d.pairs)) {
      if (!p.kept || p.use) continue;
      const [id, other] = key.split('-');
      add(key, id, names(key) + ' · ' + move(key, p).title, other, !!p.strain);
    }
    return rows.length
      ? `<details data-ready-moves open><summary>Кому предложить ход · ${rows.length}</summary>${rows.join('')}</details>`
      : '';
  }
  window.HeroScenes = { hook, invite, postcard, recall, moves };
})();
