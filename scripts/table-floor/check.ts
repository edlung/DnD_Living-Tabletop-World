import postcss, { type AtRule } from 'postcss';

import { conditionOf } from './css-floor.ts';

/**
 * The floor checked on the built client (offline Stage 1620, ADR 0100): what would stop a card or
 * the TV on an old browser, found in `dist` before a build is shipped. In the styles — a modern
 * value outside `@supports`, or a media query written as a range. In the scripts — syntax a
 * browser of the floor cannot even load (the whole page stays blank), and calls it has not got
 * that the code does not guard.
 */
export interface FloorFinding {
  readonly file: string;
  readonly what: string;
}

export function checkStyles(file: string, css: string): FloorFinding[] {
  const found: FloorFinding[] = [];
  const root = postcss.parse(css);
  root.walkDecls((decl) => {
    if (!conditionOf(decl.value)) return;
    for (let up = decl.parent; up; up = up.parent as typeof up)
      if (up.type === 'atrule' && (up as AtRule).name === 'supports') return;
    found.push({ file, what: `outside @supports: ${decl.prop}: ${decl.value.slice(0, 80)}` });
  });
  root.walkDecls(/^(?:translate|rotate|scale)$/, (decl) => {
    found.push({ file, what: `${decl.prop}: as a property of its own (Chromium before 104)` });
  });
  root.walkAtRules('media', (rule) => {
    if (/[<>]/.test(rule.params)) found.push({ file, what: `a range in @media ${rule.params}` });
  });
  root.walkRules(/:has\(/, (rule) => {
    found.push({ file, what: `:has() in ${rule.selector.slice(0, 80)}` });
  });
  return found;
}

/** Syntax and calls a script must not hold; each with why. */
const SCRIPT_RULES: readonly { readonly test: RegExp; readonly what: string }[] = [
  {
    test: /\(\?<[=!]/,
    what: 'a lookbehind in a regular expression (Safari before 16.4 loads nothing)',
  },
  { test: /\bstatic\s*\{/, what: 'a class static block (Safari before 16.4 loads nothing)' },
  {
    test: /\.(?:toSorted|toReversed|toSpliced|findLast|findLastIndex)\(/,
    what: 'an array method newer than the floor',
  },
  { test: /\bstructuredClone\(/, what: 'structuredClone (Chromium before 98)' },
  { test: /\bObject\.groupBy\(|\bPromise\.withResolvers\(/, what: 'a call newer than the floor' },
];

/** Calls that are fine only behind a check that the browser has them. */
const GUARDED: readonly { readonly call: RegExp; readonly guard: RegExp; readonly what: string }[] =
  [
    {
      call: /AbortSignal\.timeout\(/,
      guard: /typeof AbortSignal\.timeout\s*={2,3}\s*["'`]function["'`]/,
      what: 'AbortSignal.timeout without a check (Safari before 16, Chromium before 103)',
    },
    {
      call: /new DecompressionStream\(/,
      guard: /try\s*\{[^}]*new DecompressionStream\(/,
      what: 'DecompressionStream outside try (Safari before 16.4, Chromium before 103)',
    },
  ];

export function checkScript(file: string, js: string): FloorFinding[] {
  const found = SCRIPT_RULES.filter((rule) => rule.test.test(js)).map((rule) => ({
    file,
    what: rule.what,
  }));
  for (const rule of GUARDED)
    if (rule.call.test(js) && !rule.guard.test(js)) found.push({ file, what: rule.what });
  return found;
}
