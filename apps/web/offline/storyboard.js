(() => {
  const { chapters, people } = window.DMBook;
  const { cue, places, handouts } = window.Lighthouse;
  const numerals = 'I II III IV V VI VII VIII IX X XI XII'.split(' ');
  const pages = [];
  for (const [i, chapter] of chapters.entries()) {
    const start = pages.length;
    for (const [n, page] of chapter.pages.entries()) {
      const moment = cue({ chapter: i, scene: n });
      const art = page.illustration;
      // Keep the public location independent of the DM's current camera.
      const person = people.find(
        (p) =>
          p.key ===
          (page.people.find((v) => chapter.people.includes(v.person))?.person ?? chapter.people[0]),
      );
      const letter = moment.cards[0] ?? chapter.handouts[0]?.replace('handout-', '');
      pages.push({
        i,
        n,
        start,
        index: pages.length,
        number: numerals[i],
        chapter,
        page,
        moment,
        art,
        person,
        letter,
        card: handouts[letter],
        location: places[chapter.place].name,
        camera: n === 2 ? [0.92, 0.37, 1.32] : n === 1 ? [0.7, 0.45, 1.015] : [0.66, 0.23, 1.005],
      });
    }
  }
  const thumbs = pages.filter((p) => p.n === 0).map((p) => ({ ...p, art: p.chapter.illustration }));
  const sceneImages = (page) => [
    ...pages.slice(page.start, page.start + page.chapter.pages.length).map((p) => p.art),
    'portrait-asya',
    'portrait-tess',
    'portrait-finn',
    'portrait-' + page.person.key,
    'item-d20',
  ];
  const imagesFor = (page, screen) =>
    screen === 'atlas'
      ? ['archipelago']
      : screen === 'chapters'
        ? thumbs.map((p) => p.art)
        : sceneImages(page);
  Object.assign(window.Lantern, { pages, thumbs, places, imagesFor });
})();
