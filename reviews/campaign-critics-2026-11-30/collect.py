"""Check the critics' reports and gather what the summary and the library critic read.

Usage: python3 -B reviews/campaign-critics-2026-11-30/collect.py <chunks-dir> [--out DIR]
<chunks-dir> is the output of prepare.py (one folder of NN-<part>.txt per campaign). For every
campaign folder of this directory, checks story.md and prose.md: the JSON header parses and its
counts match the К/В/М findings; every cited address `<file>.json#<path>` exists in the campaign's
text; every «quote» after «Цитата:» is in the text (its longest fragment between ellipses). Writes
<out>/scores.tsv (one row a report), <out>/passports.md (every «Паспорт сюжета») and
<out>/repeats.md (every «Повторы и штампы»), and prints the checks. <out> defaults to
<chunks-dir>/../collect.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ADDRESS = re.compile(r'`([A-Za-z0-9-]+\.json#[^`\s]*)`')
QUOTE = re.compile(r'Цитата:\s*«(.+?)»(?:\s*[(;,.]|\s*$)', re.M)
FINDING = re.compile(r'^### ([КВМ])(\d+)\.', re.M)
KINDS = {'К': 'critical', 'В': 'major', 'М': 'minor'}


def norm(s: str) -> str:
    s = s.replace('ё', 'е').replace('Ё', 'Е')
    return re.sub(r'\s+', ' ', s).strip()


def section(text: str, title: str) -> str:
    m = re.search(rf'^## {re.escape(title)}\s*$(.*?)(?=^## |\Z)', text, re.M | re.S)
    return m.group(1).strip() if m else ''


def check(report: Path, lines: list[str], corpus: str) -> dict:
    text = report.read_text('utf-8')
    out: dict = {'file': str(report.relative_to(HERE)), 'problems': []}
    m = re.search(r'```json\s*(\{.*?\})\s*```', text, re.S)
    try:
        head = json.loads(m.group(1)) if m else None
    except json.JSONDecodeError as e:
        head = None
        out['problems'].append(f'header JSON: {e}')
    if head is None:
        out['problems'].append('no header')
        head = {}
    out['head'] = head
    found = {v: 0 for v in KINDS.values()}
    for kind, _ in FINDING.findall(section(text, 'Находки')):
        found[KINDS[kind]] += 1
    out['found'] = found
    if head.get('findings') != found:
        out['problems'].append(f'counts {head.get("findings")} != findings {found}')
    addrs = sorted(set(ADDRESS.findall(text)))
    missing = []
    for a in addrs:
        file = a.split('#', 1)[0]
        ok = any(l.startswith(a) and l[len(a):len(a) + 1] in (' ', '.', '[') for l in lines)
        if not ok and file not in corpus:
            ok = None  # a file the reading chunks do not hold (e.g. README.md)
        if ok is False:
            missing.append(a)
    out['addresses'] = len(addrs)
    out['missing'] = missing
    quotes = QUOTE.findall(text)
    bad = []
    for q in quotes:
        parts = [p.strip(' .,;:!?—-«»"') for p in re.split(r'…|\.\.\.|\[…\]', q)]
        longest = max(parts, key=len) if parts else ''
        if len(longest) >= 12 and norm(longest) not in corpus:
            bad.append(q[:80])
    out['quotes'] = len(quotes)
    out['bad_quotes'] = bad
    out['words'] = len(re.findall(r'\w+', text))
    return out


def main() -> None:
    args = sys.argv[1:]
    out_dir = None
    if '--out' in args:
        i = args.index('--out')
        out_dir = Path(args[i + 1])
        del args[i:i + 2]
    chunks = Path(args[0])
    out_dir = out_dir or chunks.resolve().parent / 'collect'
    out_dir.mkdir(parents=True, exist_ok=True)
    rows, passports, repeats = [], [], []
    total = {'reports': 0, 'addresses': 0, 'missing': 0, 'quotes': 0, 'bad_quotes': 0}
    for camp in sorted(p for p in chunks.iterdir() if p.is_dir() and not p.name.startswith('.')):
        lines, corpus_parts = [], []
        for f in sorted(camp.glob('*.txt')):
            t = f.read_text('utf-8')
            lines += t.splitlines()
            corpus_parts.append(t)
        corpus = norm('\n'.join(corpus_parts))
        for lens in ('story', 'prose'):
            report = HERE / camp.name / f'{lens}.md'
            if not report.exists():
                print(f'MISSING {camp.name}/{lens}.md')
                continue
            r = check(report, lines, corpus)
            total['reports'] += 1
            total['addresses'] += r['addresses']
            total['missing'] += len(r['missing'])
            total['quotes'] += r['quotes']
            total['bad_quotes'] += len(r['bad_quotes'])
            h = r['head']
            scores = h.get('scores', {})
            rows.append('\t'.join(str(x) for x in (
                camp.name, h.get('path', ''), lens,
                *[scores.get(k, '') for k in (('plot', 'twists', 'branches') if lens == 'story'
                                               else ('descriptions', 'dialogues', 'language'))],
                r['found']['critical'], r['found']['major'], r['found']['minor'], r['words'],
                h.get('verdict', ''), h.get('top', ''))))
            text = report.read_text('utf-8')
            title = text.splitlines()[0].lstrip('# ').split(' — ')[0] if text else camp.name
            if lens == 'story':
                passports.append(f'## {title} (`{h.get("path", camp.name)}`)\n\n'
                                 + section(text, 'Паспорт сюжета') + '\n')
            else:
                repeats.append(f'## {title} (`{h.get("path", camp.name)}`)\n\n'
                               + section(text, 'Повторы и штампы') + '\n')
            flag = 'OK ' if not (r['problems'] or r['missing'] or r['bad_quotes']) else 'FIX'
            print(f'{flag} {camp.name}/{lens}: {r["words"]}w, {sum(r["found"].values())} findings '
                  f'{r["found"]}, addresses {r["addresses"]} (missing {len(r["missing"])}), '
                  f'quotes {r["quotes"]} (not found {len(r["bad_quotes"])})')
            for p in r['problems']:
                print(f'    - {p}')
            for a in r['missing'][:8]:
                print(f'    - address not found: {a}')
            for q in r['bad_quotes'][:5]:
                print(f'    - quote not found: «{q}»')
    header = ('id\tpath\tlens\ts1\ts2\ts3\tcritical\tmajor\tminor\twords\tverdict\ttop')
    (out_dir / 'scores.tsv').write_text(header + '\n' + '\n'.join(rows) + '\n', 'utf-8')
    (out_dir / 'passports.md').write_text('# Паспорта сюжета\n\n' + '\n'.join(passports), 'utf-8')
    (out_dir / 'repeats.md').write_text('# Повторы и штампы\n\n' + '\n'.join(repeats), 'utf-8')
    print(json.dumps(total, ensure_ascii=False))


if __name__ == '__main__':
    main()
