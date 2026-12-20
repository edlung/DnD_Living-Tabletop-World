(() => {
  window.SheetBackup = (selected, tv) => {
    const heroes = window.LighthouseHeroes,
      lan = window.TableLAN,
      stats = window.GrowthStats,
      growth = window.SheetGrowth;
    const savedHero = (data, key) => stats.hero(key, data.extras?.sheetGrowth?.[key]);
    const { valid, fields, entry } = window.TableBackup;
    const keys = Object.keys(heroes);
    return window.TableVault.configure(
      {
        role: 'player',
        explain: lan
          ? 'Копия листа содержит ваши автономные записи. Общую карту, задания, журнал, опыт, уровни, здоровье, состояния, вещи, снаряжение, способности, мастерскую и казну стола сохраняет мастер в книге.'
          : 'Герой и здоровье сохраняются автоматически. Копия включает вещи и записи всех трёх героев на этом устройстве. Храните её у себя.',
        position: (data) => {
          const hp = data.party.find((member) => member.hero === data.selected).hp;
          const hero = savedHero(data, data.selected);
          return (
            hero.name +
            ' · ' +
            hp +
            '/' +
            hero.hp +
            (data.extras?.sheetGrowth?.[data.selected]
              ? ' · ур. ' + data.extras.sheetGrowth[data.selected].level
              : '')
          );
        },
        blocked: (restore) =>
          restore && lan?.active() && lan.occupied()
            ? 'Освободите место перед восстановлением листов.'
            : restore && tv.active('tv')
              ? 'Перед восстановлением закройте окно ТВ.'
              : window.DecisionSheet.pending().length
                ? 'Сохраните или сбросьте черновики решений и последствий.'
                : window.ClueSheet.pending().length
                  ? 'Сохраните или сбросьте черновики улик и тайн.'
                  : window.ContactSheet.pending().length
                    ? 'Сохраните или сбросьте черновики знакомых и обещаний.'
                    : window.CraftPanel.pending().length
                      ? 'Сохраните или отмените черновик мастерской.'
                      : window.MarketPanel.pending().length
                        ? 'Сохраните или отмените черновик лавки.'
                        : window.LootPanel.pending().length
                          ? 'Завершите или отмените черновик добычи.'
                          : window.RoadPanel.pending().length ||
                              window.CampPanel.pending().length ||
                              window.WeatherPanel.pending().length ||
                              window.QuestSheet.pending().length
                            ? 'Сохраните или сбросьте черновики привала, погоды, расписания, заданий и журнала.'
                            : window.HeroPaths.drafts.size
                              ? 'Сохраните или сбросьте черновики личных историй.'
                              : window.Satchel.pending().length
                                ? 'Сохраните личные заметки или верните прежний текст.'
                                : window.SheetHealth.dirty()
                                  ? 'Сначала повторите сохранение здоровья на листе каждого героя.'
                                  : '',
        snapshot: () => ({
          selected: selected(),
          party: keys.map((hero) => ({ hero, hp: window.LifeSheet.saved(hero) })),
        }),
        updates(data, extras) {
          valid(
            window.GrowthRules.linked(extras.sheetGrowth, extras.sheetLife, extras.sheetPowers),
          );
          const roster = Object.fromEntries(
            keys.map((k) => [k, stats.hero(k, extras.sheetGrowth?.[k])]),
          );

          valid(
            fields(data, ['selected', 'party']) &&
              keys.includes(data.selected) &&
              Array.isArray(data.party),
          );
          valid(
            data.party.length === keys.length &&
              data.party.every((v) => window.TableData.hero(v, roster)) &&
              new Set(data.party.map((v) => v.hero)).size === keys.length,
          );
          return [
            entry('hero', data.selected),
            ...data.party.map((v) => entry('hp-' + v.hero, v.hp)),
          ];
        },
        describe: (data) =>
          heroes[data.selected].name +
          ' · ' +
          data.party
            .map(
              (v) =>
                heroes[v.hero].name.split(' ')[0] + ' ' + v.hp + '/' + savedHero(data, v.hero).hp,
            )
            .join(' · '),
      },
      [
        ...window.Satchel.extensions,
        window.HeroPaths.extension,
        window.SheetPowers.extension,
        window.LifeSheet.extension,
        growth.extension,
        window.MarketConnection.extension,
        window.CraftConnection.extension,
        window.GearConnection.extension,
        window.QuestSheet.extension,
        window.ChartSheet.extension,
        window.ContactSheet.extension,
        window.ClueSheet.extension,
        window.DecisionSheet.extension,
      ],
    );
  };
})();
