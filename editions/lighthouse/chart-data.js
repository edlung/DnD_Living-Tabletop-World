// Portable public map. The route indexes only the disclosed list, never a book page.
(() => {
  const fields = (d, names) =>
    d &&
    typeof d === 'object' &&
    !Array.isArray(d) &&
    Object.keys(d).length === names.length &&
    names.every((key) => Object.hasOwn(d, key));
  const point = (v) => Number.isFinite(v) && v >= 0.09 && v <= 0.91;
  function valid(d) {
    if (
      !fields(d, ['type', 'sites', 'route']) ||
      d.type !== 'lighthouse-chart-1' ||
      !Array.isArray(d.sites) ||
      d.sites.length > 10 ||
      !Array.isArray(d.route) ||
      d.route.length > 120
    )
      return false;
    for (const [i, s] of d.sites.entries()) {
      if (
        !fields(s, ['name', 'x', 'y']) ||
        typeof s.name !== 'string' ||
        !/^[А-Яа-яЁё «»-]{1,48}$/.test(s.name) ||
        !s.name.trim() ||
        !point(s.x) ||
        !point(s.y) ||
        d.sites
          .slice(0, i)
          .some(
            (p) => p.name === s.name || (Math.abs(p.x - s.x) < 0.21 && Math.abs(p.y - s.y) < 0.29),
          )
      )
        return false;
    }
    return d.route.every((i) => Number.isInteger(i) && i >= 0 && i < d.sites.length);
  }
  const empty = () => ({ type: 'lighthouse-chart-1', sites: [], route: [] });
  const current = (d) => d?.sites[d.route.at(-1)];
  const describe = (d) =>
    (current(d)?.name ?? 'Старт не отмечен') +
    ' · Мест ' +
    d.sites.length +
    ' · Остановок ' +
    d.route.length;
  globalThis.SeaChart = { valid, empty, current, describe };
})();
