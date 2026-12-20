// Private battle controls. Only the committed public frame leaves the book.
(() => {
  function step(frame, delta) {
    const count = frame.pieces.length;
    let turn = frame.turn + delta,
      round = frame.round;
    if (turn < 0) {
      turn = count - 1;
      round--;
    }
    if (turn >= count) {
      turn = 0;
      round++;
    }
    if (round < 1 || !Number.isSafeInteger(round)) return frame;
    return { ...frame, turn, round };
  }
  function startingBattle(key) {
    const entry = window.Lighthouse.fights[key];
    const pieces = entry.actors.map(({ id, name, x, y }) => ({
      x,
      y,
      name,
      portrait: window.Lighthouse.people[id]?.portrait ?? window.Lighthouse.opponents[id],
    }));
    return { kind: 'battle', title: entry.title, art: entry.map, round: 1, turn: 0, pieces };
  }
  function matches(key, frame) {
    if (
      !window.PublicFrames.valid(frame) ||
      frame.kind !== 'battle' ||
      frame.footsteps ||
      frame.zone ||
      frame.spans
    )
      return false;
    const expected = startingBattle(key);
    return (
      frame.title === expected.title &&
      frame.art === expected.art &&
      frame.pieces.length === expected.pieces.length &&
      new Set(frame.pieces.map((p) => p.y * 10 + p.x)).size === frame.pieces.length &&
      frame.pieces.every(
        (piece, i) =>
          piece.name === expected.pieces[i].name &&
          (piece.portrait === expected.pieces[i].portrait ||
            (piece.portrait === 'automaton' &&
              window.Lighthouse.opponents[window.Lighthouse.fights[key].actors[i].id] !==
                undefined)),
      )
    );
  }
  // A version-one save used the same portrait for every automaton. Keep
  // positions, turns and round, and refresh only the validated portraits.
  function withPortraits(key, saved) {
    const { pieces } = startingBattle(key);
    return {
      ...saved,
      pieces: saved.pieces.map((p, i) => ({ ...p, portrait: pieces[i].portrait })),
    };
  }
  function untouched(id, f) {
    return (
      f.turn === 0 &&
      f.round === 1 &&
      !f.sight &&
      !f.ground &&
      !f.grip &&
      !window.ActionLedger.snapshot()?.[id] &&
      !window.MoveLedger.snapshot()?.[id] &&
      !window.RoundNotes.changed(id) &&
      !window.Initiative.changed(id) &&
      !window.EncounterHealth.changed(id) &&
      f.pieces.every((p, i) => {
        const start = window.Lighthouse.fights[id].actors[i];
        return p.x === start.x && p.y === start.y;
      })
    );
  }
  window.TableBattle = { untouched, step, startingBattle, matches, withPortraits };
})();
