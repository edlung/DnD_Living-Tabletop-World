import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import postcss, {
  type AtRule,
  type ChildNode,
  type Declaration,
  type Plugin,
  type Rule,
} from 'postcss';

import { twinOf, withoutMixes } from './colors.ts';

/**
 * The floor under the client's styles (offline Stage 1620, ADR 0100). A player's old phone and a
 * TV's own browser read CSS a few years old: no `color-mix()`, no container units (`cqh`, `cqw`),
 * no `dvh`. A declaration with one of them and a `var()` is not dropped by such a browser — it is
 * kept and found wrong only when used, and the property falls to nothing. So for every such
 * declaration this plugin writes what an old browser understands in its place and moves the
 * declaration itself into `@supports` right after its rule:
 *
 *     .x { border-color: rgba(var(--accent-rgb), 0.35) }
 *     @supports (color: color-mix(in srgb, red, red)) {
 *       .x { border-color: color-mix(in srgb, var(--accent) 35%, transparent) }
 *     }
 *
 * A browser that has the feature draws exactly what was written. A container unit becomes the
 * viewport's (`cqh` → `vh`): right for the TV, whose screen is its container. A custom property
 * that holds a colour gets a twin of three numbers beside it (`--ink-rgb: 44, 29, 20`).
 */
const FEATURES = [
  { test: /color-mix\(/, supports: '(color: color-mix(in srgb, red, red))' },
  { test: /\dcq(?:h|w|i|b|min|max)\b/, supports: '(width: 1cqw)' },
  { test: /\d[dsl]v[hw]\b/, supports: '(height: 1dvh)' },
] as const;

const CQ: Readonly<Record<string, string>> = {
  cqh: 'vh',
  cqb: 'vh',
  cqw: 'vw',
  cqi: 'vw',
  cqmin: 'vmin',
  cqmax: 'vmax',
};

/** The condition a value needs, or '' when an old browser reads it as it is. */
export function conditionOf(value: string): string {
  // A font or a picture written into the stylesheet is bytes, not units.
  const words = value.replace(/url\([^)]*\)/g, '');
  return FEATURES.filter((feature) => feature.test.test(words))
    .map((feature) => feature.supports)
    .join(' and ');
}

/** The same value for a browser without the features; null when it cannot be written. */
export function floorValue(value: string, twins: ReadonlySet<string>): string | null {
  const plain = value.includes('color-mix(') ? withoutMixes(value, twins) : value;
  if (plain === null) return null;
  return plain
    .replace(
      /(\d)(cq(?:h|w|i|b|min|max))\b/g,
      (_all, digit: string, unit: string) => digit + (CQ[unit] ?? unit),
    )
    .replace(/(\d)[dsl](v[hw])\b/g, '$1$2');
}

const TWIN = /^--[\w-]+-rgb$/;

/**
 * The custom properties that will have a twin: those some stylesheet gives a written colour, an
 * alias of one or a mix that falls back to one, and those the page sets by script (`extra`).
 */
export function twinNames(sheets: readonly string[], extra: readonly string[] = []): Set<string> {
  const values = new Map<string, string[]>();
  for (const sheet of sheets)
    postcss.parse(sheet).walkDecls(/^--/, (decl) => {
      values.set(decl.prop.slice(2), [...(values.get(decl.prop.slice(2)) ?? []), decl.value]);
    });
  const twins = new Set(extra);
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, all] of values) {
      // Every place that sets the property must be able to set its twin, or the twin would lag.
      if (twins.has(name) || !all.every((value) => twinOf(value, twins) !== null)) continue;
      twins.add(name);
      grew = true;
    }
  }
  return twins;
}

/** The twins of a folder of stylesheets, for the build. */
export function twinsOfFolder(folder: string, extra: readonly string[] = []): Set<string> {
  const sheets = readdirSync(folder)
    .filter((name) => name.endsWith('.css'))
    .map((name) => readFileSync(join(folder, name), 'utf8'));
  return twinNames(sheets, extra);
}

const inKeyframes = (node: ChildNode): AtRule | null => {
  for (let up = node.parent; up; up = up.parent as ChildNode['parent'])
    if (up.type === 'atrule' && /keyframes$/.test((up as AtRule).name)) return up as AtRule;
  return null;
};

export function cssFloor(options: { readonly twins: ReadonlySet<string> }): Plugin {
  const { twins } = options;
  return {
    postcssPlugin: 'ltw-css-floor',
    Once(root) {
      // Custom properties get their twins first.
      root.walkDecls(/^--/, (decl) => {
        const name = decl.prop.slice(2);
        if (TWIN.test(decl.prop) || !twins.has(name)) return;
        const twin = twinOf(decl.value, twins);
        if (twin !== null) decl.cloneAfter({ prop: `${decl.prop}-rgb`, value: twin });
      });

      // Animations: the whole animation again inside `@supports`, the plain one made readable.
      const frames = new Set<AtRule>();
      const rules: Rule[] = [];
      root.walkRules((rule) => {
        const animation = inKeyframes(rule);
        if (animation) {
          if (rule.some((node) => node.type === 'decl' && conditionOf(node.value) !== ''))
            frames.add(animation);
        } else rules.push(rule);
      });
      for (const animation of frames) {
        const conditions = new Set<string>();
        const written = animation.clone();
        const unread: string[] = [];
        animation.walkDecls((decl) => {
          const condition = conditionOf(decl.value);
          if (!condition) return;
          const plain = floorValue(decl.value, twins);
          if (plain === null) unread.push(decl.value);
          else decl.value = plain;
          for (const part of condition.split(' and ')) conditions.add(part);
        });
        if (unread.length) {
          animation.replaceWith(written);
          continue;
        }
        const guard = postcss.atRule({ name: 'supports', params: [...conditions].join(' and ') });
        guard.append(written);
        animation.after(guard);
      }

      for (const rule of rules) {
        const moved = new Map<string, Declaration[]>();
        rule.each((node) => {
          if (node.type !== 'decl') return;
          const condition = conditionOf(node.value);
          if (!condition) return;
          const plain = floorValue(node.value, twins);
          if (plain === null) return;
          moved.set(condition, [...(moved.get(condition) ?? []), node.clone()]);
          node.value = plain;
        });
        let after: ChildNode = rule;
        for (const [condition, declarations] of moved) {
          const guard = postcss.atRule({ name: 'supports', params: condition });
          const inside = rule.clone({ nodes: [] });
          inside.append(declarations);
          guard.append(inside);
          after.after(guard);
          after = guard;
        }
      }
    },
  };
}
