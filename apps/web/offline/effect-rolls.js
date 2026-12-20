// The private weapon reference stays in this window. Only the ordinary numeric
// roll can be copied to the display or the LAN relay.
(() => {
  const sources = new WeakMap();
  function prepare(actor, button) {
    const key = button.attack ?? button.weapon;
    const w = window.GrowthStats.current(actor)?.weapons.find((w) => w.weaponId === key);
    if (!w || w.disabled) return null;
    const attack = !!button.attack;
    return {
      title: (attack ? 'Атака · ' : 'Урон · ') + window.EffectView.name(w),
      sides: attack ? 20 : w.damage.sides,
      count: attack ? 1 : w.damage.count,
      modifier: attack ? w.attack : w.damage.bonus,
      weapon: { key, on: w.on, attack },
    };
  }
  function bind(dialog, form, actor, source) {
    const { key, attack, on } = source;
    const amount = form.elements.modifier,
      die = form.elements.die;
    const notice = document.createElement('p');
    notice.className = 'ef-update';
    notice.setAttribute('role', 'status');
    form.querySelector('.mod-box').after(notice);
    const button = form.querySelector('[type=submit]');
    let customNumber = false,
      customDie = false;
    amount.addEventListener('input', () => {
      customNumber = true;
    });
    for (const radio of die)
      radio.addEventListener('input', () => {
        customDie = true;
      });
    const refresh = () => {
      const h = window.GrowthStats.current(actor);
      const w = h.weapons.find((v) => v.weaponId === key);
      const missing = !w || w.disabled || (on && !w.on);
      button.disabled = missing;
      if (missing) {
        const id = Number(key.split('-')[1]);
        const spare =
          !w && window.GrowthStats.inventory(actor)?.people[actor]?.pieces.find((p) => p.id === id);
        notice.textContent =
          w?.broken || spare?.hp === 0
            ? 'Оружие сломано. Нужен ремонт.'
            : 'Оружие снято или изменено. Выберите его заново.';
        return false;
      }
      const { signed } = window.AtTable;
      const rule = attack ? 'd20 ' + signed(w.attack) : window.EffectView.formula(w.damage);
      if (!customNumber) amount.value = attack ? w.attack : w.damage.bonus;
      if (!customDie) {
        die.value = attack ? 'd20' : (w.damage.count === 2 ? '2' : '') + 'd' + w.damage.sides;
      }
      notice.textContent =
        (customNumber || customDie ? 'Вручную · По листу ' + rule + ' · ' : '') +
        window.TableRolls.abilities[w.ability] +
        ' ' +
        signed(w.mod) +
        (attack ? ' · Мастерство +' + w.mastery : '') +
        ' · Вещи ' +
        signed(
          attack
            ? w.ownAttack + h.equipment.bonuses.attack
            : w.ownDamage + h.equipment.bonuses.damage,
        );
      const spell = attack ? h.charms?.hit : h.charms?.damage;
      if (spell) notice.textContent += ' · Эффект ' + signed(spell);
      return true;
    };
    dialog.scrollTop = 0;
    return refresh;
  }
  function repeat(roll) {
    const source = sources.get(roll);
    if (!source) return false;
    const prepared = prepare(
      roll.actor,
      source.attack ? { attack: source.key } : { weapon: source.key },
    );
    if (!prepared || (source.on && !prepared.weapon.on))
      window.AtTable.tell('Проверьте оружие. Для этого броска его нужно надеть.');
    else window.SheetWeapons.open(prepared);
    return true;
  }

  // Patch the relevant values in place, preserving the open section, scroll and
  // the player's choice to prepare (rather than immediately roll) a check.
  let signature;
  function refresh(card, h) {
    const { signed } = window.AtTable;
    const key = JSON.stringify([h.name, h.ac, h.abilities, h.skills, h.weapons, h.equipment.worn]);
    const strip = card.querySelector('[data-sheet-effects]');
    if (!strip || (signature === key && strip.onclick)) return;
    signature = key;
    const { base, worn } = h.equipment;
    const changes = h.abilities.flatMap((a, i) =>
      a.score !== base.abilities[i].score
        ? [window.TableRolls.abilities[a.key] + ' ' + signed(a.score - base.abilities[i].score)]
        : [],
    );
    if (h.ac !== base.ac) changes.unshift('Защита ' + signed(h.ac - base.ac));
    const weapons = window.EffectView.active(h),
      first = weapons[0];
    if (first)
      changes.push(
        (weapons.length > 1 ? first.name + ' · ' : '') +
          'Атака ' +
          signed(first.attack) +
          ' · Урон ' +
          window.EffectView.formula(first.damage),
      );
    strip.hidden = !worn.length;
    strip.textContent =
      (h.charms ? 'Снаряжение и эффекты · ' : 'Снаряжение · ') +
      (changes.join(' · ') || 'Посмотреть расчёт') +
      ' ›';
    strip.onclick = () => window.GearPanel.open({ stats: true });
    card.querySelector('[data-sheet-ac]').textContent = h.ac;
    for (const a of h.abilities) {
      const b = card.querySelector('[data-ability="' + a.key + '"]');
      b.querySelector('b').textContent = a.score;
      b.querySelector('small').textContent = signed(a.modifier);
      b.setAttribute(
        'aria-label',
        window.TableRolls.abilities[a.key] + ', бросить d20 ' + signed(a.modifier),
      );
      b.toggleAttribute(
        'data-boosted',
        a.score !== base.abilities.find((x) => x.key === a.key).score,
      );
    }
    for (const b of card.querySelectorAll('[data-skill]')) {
      const skill = b.dataset.skill;
      b.querySelector('b').textContent = signed(h.skills[skill]);
      b.toggleAttribute('data-boosted', h.skills[skill] !== base.skills[skill]);
    }
    const section = card.querySelector('#weapons .sheet-rolls');
    const focus = section.contains(document.activeElement) ? document.activeElement.dataset : null;
    section.innerHTML = window.EffectView.sheet(h);
    card.querySelector('#weapons gear-link').refresh();
    if (focus)
      section
        .querySelector(
          focus.weapon
            ? '[data-weapon="' + focus.weapon + '"]'
            : '[data-attack="' + focus.attack + '"]',
        )
        ?.focus({ preventScroll: true });
  }
  window.SheetWeapons = { refresh };
  window.EffectRolls = {
    prepare,
    bind,
    repeat,
    record: (roll, source) => sources.set(roll, source),
  };
})();
