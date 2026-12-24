import { describe, expect, it } from 'vitest';

import { checkScript, checkStyles } from './check.ts';

const what = (found: readonly { what: string }[]): string[] => found.map((f) => f.what);

describe('the built styles under their floor', () => {
  it('pass when every modern value is inside @supports', () => {
    expect(
      checkStyles(
        'a.css',
        '.x{color:rgba(var(--accent-rgb),.3)}@supports (color:color-mix(in srgb,red,red)){.x{color:color-mix(in srgb,var(--accent) 30%,transparent)}}@media (max-width:480px){.y{height:100vh}}',
      ),
    ).toEqual([]);
  });

  it('name a modern value left bare, a range in a media query and :has()', () => {
    const found = what(
      checkStyles(
        'a.css',
        '.x{width:94cqw}.p{min-height:100dvh}@media (width<=480px){.y{gap:0}}.a:has(.b) .c{top:0}',
      ),
    );
    expect(found).toHaveLength(4);
    expect(found[0]).toContain('outside @supports: width: 94cqw');
    expect(found[2]).toContain('a range in @media');
    expect(found[3]).toContain(':has()');
  });

  it('name a shift, a turn or a scale written as a property of its own', () => {
    const found = what(
      checkStyles(
        'a.css',
        '.x{translate:-50% 0;rotate:3deg}.y{transform:translate(-50%) scale(2)}',
      ),
    );
    expect(found).toHaveLength(2);
    expect(found[0]).toContain('translate:');
    expect(found[1]).toContain('rotate:');
  });

  it('do not take a font’s bytes for a unit', () => {
    expect(
      checkStyles('a.css', '@font-face{src:url(data:font/woff2;base64,AA1cqhBB2dvhCC)}'),
    ).toEqual([]);
  });
});

describe('the built scripts under their floor', () => {
  it('pass when the new calls are guarded', () => {
    const js =
      'function w(e){if(typeof AbortSignal.timeout=="function")return AbortSignal.timeout(e)}' +
      'async function i(e){let t;try{t=new DecompressionStream("deflate-raw")}catch{return n(e)}}' +
      'const names=/(?<year>\\d{4})/;class A{static x=1}';
    expect(checkScript('a.js', js)).toEqual([]);
  });

  it('name what would stop an old browser', () => {
    expect(what(checkScript('a.js', 'const r=/(?<=a)b/;'))[0]).toContain('lookbehind');
    expect(what(checkScript('a.js', 'const r=new RegExp("(?<!a)b");'))[0]).toContain('lookbehind');
    expect(what(checkScript('a.js', 'class A{static{A.x=1}}'))[0]).toContain('static block');
    expect(what(checkScript('a.js', 'fetch(u,{signal:AbortSignal.timeout(4e3)})'))[0]).toContain(
      'AbortSignal.timeout',
    );
    expect(
      what(checkScript('a.js', 'x.pipeThrough(new DecompressionStream("gzip"))'))[0],
    ).toContain('DecompressionStream');
    expect(what(checkScript('a.js', 'a.toSorted()'))[0]).toContain('array method');
  });
});
