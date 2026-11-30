"""Check the critics' reports and gather what the summary and the library critic read.

Usage: python3 -B reviews/campaign-critics-2026-11-30/collect.py <chunks-dir> [--only ID] [--out DIR]
<chunks-dir> is the output of prepare.py (one folder of NN-<part>.txt per campaign). For every
campaign folder there (or only ID), checks the reports of this directory — review.md (one critic,
lens «full») or story.md and prose.md (the pilot's two lenses): the JSON header parses and its
counts match the К/В/М findings; every cited address `<file>.json#<path>` exists in the campaign's
text (`[*]` stands for any index); every «quote» after «Цитата:» is in the text (its longest
fragment between ellipses). Without --only, writes to <out> (default <chunks-dir>/../collect):
scores.tsv (a row a report), types.tsv (findings by «Тип» and severity), passports.md (every
«Паспорт сюжета») and repeats.md (every «Повторы и штампы»).
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
ADDRESS = re.compile(r'`([A-Za-z0-9-]+\.json#[^`\s]*)`')
QUOTE = re.compile(r'Цитата:\s*«(.+?)»(?:\s*[(;,.—–-]|\s*$)', re.M)
FINDING = re.compile(r'^### ([КВМ])(\d+)\.', re.M)
TYPE = re.compile(r'^### ([КВМ])\d+\..*?\n\s*- Тип:\s*`?([^`\n]+?)`?[ \t]*$', re.M)
KINDS = {'К': 'critical', 'В': 'major', 'М': 'minor'}
SCORES = {
    'story': ('plot', 'twists', 'branches'),
    'prose': ('descriptions', 'dialogues', 'language'),
    'full': ('plot', 'twists', 'branches', 'descriptions', 'dialogues', 'language'),
}
FILES = {'review.md': 'full', 'story.md': 'story', 'prose.md': 'prose'}


def norm(s: str) -> str:
    s = s.replace('ё', 'е').replace('Ё', 'Е')
    return re.sub(r'\s+', ' ', s).strip()


def section(text: str, title: str) -> str:
    m = re.search(rf'^## {re.escape(title)}\s*$(.*?)(?=^## |\Z)', text, re.M | re.S)
    return m.group(1).strip() if m else ''


def address_found(a: str, lines: list[str]) -> bool:
    if '[*]' in a:
        rx = re.compile(re.escape(a).replace(r'\[\*\]', r'\[\d+\]') + r'(?=[ .\[])')
        return any(rx.match(l) for l in lines)
    return any(l.startswith(a) and l[len(a):len(a) + 1] in (' ', '.', '[') for l in lines)


def check(report: Path, lens: str, lines: list[str], corpus: str, files: set[str]) -> dict:
    text = report.read_text('utf-8')
    out: dict = {'problems': [], 'lens': lens}
    m = re.search(r'```json\s*(\{.*?\})\s*```', text, re.S)
    head = {}
    if not m:
        out['problems'].append('no JSON header')
    else:
        try:
            head = json.loads(m.group(1))
        except json.JSONDecodeError as e:
            out['problems'].append(f'header JSON: {e}')
    out['head'] = head
    found = {v: 0 for v in KINDS.values()}
    findings = section(text, 'Находки')
    for kind, _ in FINDING.findall(findings):
        found[KINDS[kind]] += 1
    out['found'] = found
    if head and head.get('findings') != found:
        out['problems'].append(f'header counts {head.get("findings")} != findings {found}')
    if head and set(head.get('scores', {})) != set(SCORES[lens]):
        out['problems'].append(f'scores {sorted(head.get("scores", {}))} != {list(SCORES[lens])}')
    out['types'] = Counter((KINDS[k], t.strip().lower()) for k, t in TYPE.findall(findings))
    addrs = sorted(set(ADDRESS.findall(text)))
    out['addresses'] = len(addrs)
    out['missing'] = [a for a in addrs
                      if a.split('#', 1)[0] in files and not address_found(a, lines)]
    bad = []
    quotes = QUOTE.findall(text)
    for q in quotes:
        parts = [p.strip(' .,;:!?—-«»"') for p in re.split(r'…|\.\.\.|\[…\]', q)]
        longest = max(parts, key=len) if parts else ''
        if len(longest) >= 12 and norm(longest) not in corpus:
            bad.append(q[:90])
    out['quotes'] = len(quotes)
    out['bad_quotes'] = bad
    out['words'] = len(re.findall(r'\w+', text))
    out['text'] = text
    return out


def main() -> None:
    args = sys.argv[1:]
    opts = {}
    for flag in ('--out', '--only'):
        if flag in args:
            i = args.index(flag)
            opts[flag] = args[i + 1]
            del args[i:i + 2]
    chunks = Path(args[0])
    only = opts.get('--only')
    camps = sorted(p for p in chunks.iterdir()
                   if p.is_dir() and not p.name.startswith('.') and (not only or p.name == only))
    rows, passports, repeats, types = [], [], [], Counter()
    total = Counter()
    for camp in camps:
        texts = [f.read_text('utf-8') for f in sorted(camp.glob('*.txt'))]
        lines = [l for t in texts for l in t.splitlines()]
        files = {l.split('#', 1)[0] for l in lines if '#' in l.split(' ', 1)[0]}
        corpus = norm('\n'.join(texts))
        reports = [(HERE / camp.name / f, lens) for f, lens in FILES.items()
                   if (HERE / camp.name / f).exists()]
        if not reports:
            print(f'MISSING {camp.name}: no report')
            continue
        for report, lens in reports:
            r = check(report, lens, lines, corpus, files)
            total.update(reports=1, addresses=r['addresses'], missing=len(r['missing']),
                         quotes=r['quotes'], bad_quotes=len(r['bad_quotes']))
            types.update(r['types'])
            h, text = r['head'], r['text']
            scores = h.get('scores', {})
            rows.append('\t'.join(str(x) for x in (
                camp.name, h.get('path', ''), lens,
                *[scores.get(k, '') for k in SCORES['full']],
                r['found']['critical'], r['found']['major'], r['found']['minor'], r['words'],
                h.get('verdict', ''), h.get('top', ''))))
            title = text.splitlines()[0].lstrip('# ').split(' — ')[0] if text else camp.name
            label = f'## {title} (`{h.get("path", camp.name)}`)\n\n'
            if lens in ('story', 'full'):
                passports.append(label + section(text, 'Паспорт сюжета') + '\n')
            if lens in ('prose', 'full'):
                repeats.append(label + section(text, 'Повторы и штампы') + '\n')
            bad = r['problems'] or r['missing'] or r['bad_quotes']
            print(f'{"FIX" if bad else "OK "} {camp.name}/{report.name}: {r["words"]} words, '
                  f'findings {r["found"]}, addresses {r["addresses"]} '
                  f'(not found {len(r["missing"])}), quotes {r["quotes"]} '
                  f'(not found {len(r["bad_quotes"])}), typed {sum(r["types"].values())}')
            for p in r['problems']:
                print(f'    - {p}')
            for a in r['missing'][:12]:
                print(f'    - address not found: {a}')
            for q in r['bad_quotes'][:8]:
                print(f'    - quote not found: «{q}»')
    if only:
        return
    out_dir = Path(opts['--out']) if '--out' in opts else chunks.resolve().parent / 'collect'
    out_dir.mkdir(parents=True, exist_ok=True)
    header = 'id\tpath\tlens\t' + '\t'.join(SCORES['full']) + '\tcritical\tmajor\tminor\twords\tverdict\ttop'
    (out_dir / 'scores.tsv').write_text(header + '\n' + '\n'.join(rows) + '\n', 'utf-8')
    (out_dir / 'types.tsv').write_text(
        'severity\ttype\tcount\n' + ''.join(f'{k}\t{t}\t{n}\n' for (k, t), n in types.most_common()),
        'utf-8')
    (out_dir / 'passports.md').write_text('# Паспорта сюжета\n\n' + '\n'.join(passports), 'utf-8')
    (out_dir / 'repeats.md').write_text('# Повторы и штампы\n\n' + '\n'.join(repeats), 'utf-8')
    print(json.dumps(dict(total), ensure_ascii=False))


if __name__ == '__main__':
    main()
