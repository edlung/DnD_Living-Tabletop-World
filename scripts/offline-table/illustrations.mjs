import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

/** Only the DM entry knows which illustration belongs to each book leaf.
 * The TV receives public encounter portrait keys, never a private book key. */
export async function addIllustrations(root, files, book) {
  const read = (path) => readFile(new URL(path, root));
  const checked = async (path, row, name) => {
    const bytes = await read(path + row.file);
    if (createHash('sha256').update(bytes).digest('hex') !== row.sha256)
      throw Error('Unexpected artwork for ' + name);
    files.set('art/' + name + '.webp', bytes);
  };
  const story = JSON.parse(await read('story-art/manifest.json'));
  for (const [number, chapter] of book.chapters.entries()) {
    for (const [index, leaf] of [chapter, ...chapter.pages].entries()) {
      const plate = story.pages.find(
        (row) => row.chapter === chapter.key && row.page === (index ? leaf.key : null),
      );
      const name = String(number + 1).padStart(2, '0') + '-' + String(index).padStart(2, '0');
      if (plate?.file !== name + '.webp') throw Error('Missing illustration of ' + leaf.key);
      leaf.illustration = 'book-' + name;
      await checked('story-art/', plate, leaf.illustration);
    }
  }
  const { actors } = JSON.parse(await read('encounter-art/manifest.json'));
  const portraits = {};
  for (const actor of actors) {
    const [id] = actor.subjects['original-party'];
    if (id === 'repairer' && actor.reuse?.portrait === 'automaton.webp') {
      portraits[id] = 'automaton';
      continue;
    }
    if (!['dock-keeper-a', 'dock-keeper-b', 'repeat-guardian'].includes(id))
      throw Error('Unknown Lighthouse actor ' + id);
    portraits[id] = id;
    await checked('encounter-art/', actor, 'portrait-' + id);
  }
  if (new Set(Object.values(portraits)).size !== 4) throw Error('Incomplete Lighthouse cast');
  return portraits;
}
