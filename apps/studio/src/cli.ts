import { join } from 'node:path';

import { Codes } from './codes.ts';
import { MONTH_DOLLARS } from './config.ts';
import { Ledger, MICROS } from './ledger.ts';
import { codeWords } from './secrets.ts';
import { HeroStore } from './store.ts';

/**
 * The owner's side of the studio (ADR 0126 §7), on the server beside it:
 *
 *   node src/cli.ts new "Стол по пятницам" 6     a code for six heroes; it is shown once
 *   node src/cli.ts list                         the codes, and how many heroes each has made
 *   node src/cli.ts allow <id> 10                another number of heroes
 *   node src/cli.ts stop <id>                    the code and its devices are refused from now on
 *   node src/cli.ts spent                        the month's money by what it went for
 *   node src/cli.ts note 1.25 "пробы"            money spent elsewhere that counts into the month
 *   node src/cli.ts forget <hero>                a hero and the pictures, for good
 */
const [what, first = '', second = ''] = process.argv.slice(2);
const data = process.env['STUDIO_DATA'];
const say = (text: string) => process.stdout.write(`${text}\n`);
const stop = (text: string): never => {
  process.stderr.write(`${text}\n`);
  process.exit(1);
};
if (!data) stop('set STUDIO_DATA');
const folder = data ?? '';
const codes = new Codes(join(folder, 'codes.json'));
const ledger = new Ledger(
  join(folder, 'ledger.jsonl'),
  Number(process.env['STUDIO_MONTH_DOLLARS'] ?? MONTH_DOLLARS) * MICROS,
);
const dollars = (micros: number) => `$${(micros / MICROS).toFixed(2)}`;
const count = (text: string): number => {
  const n = Number(text);
  return Number.isInteger(n) && n > 0 && n <= 500 ? n : stop('how many heroes: from 1 to 500');
};

switch (what) {
  case 'new': {
    if (!first) stop('whose table is it?');
    const heroes = count(second);
    const { code, id } = await codes.add(first, heroes);
    say(`${codeWords(code)}   (${id}, «${first}», героев: ${String(heroes)})`);
    say('Код показан один раз: сохраните его.');
    break;
  }
  case 'list':
    for (const code of await codes.all())
      say(
        `${code.id}  «${code.name}»  героев ${String(code.used.length)} из ${String(code.heroes)}, устройств ${String(code.tokens.length)}${code.stopped ? ', остановлен' : ''}`,
      );
    break;
  case 'allow':
    if (!(await codes.allow(first, count(second)))) stop('no such code');
    break;
  case 'stop':
    if (!(await codes.stop(first))) stop('no such code');
    break;
  case 'spent':
    for (const [name, { n, micros }] of await ledger.report())
      say(`${name.padEnd(10)} ${String(n).padStart(4)}  ${dollars(micros)}`);
    say(`за месяц ${dollars(await ledger.spent())} из ${dollars(ledger.limit)}`);
    break;
  case 'note': {
    const micros = Math.ceil(Number(first) * MICROS);
    if (!Number.isSafeInteger(micros) || micros <= 0 || !second) stop('note <dollars> "<what>"');
    await ledger.note(micros, second);
    break;
  }
  case 'forget': {
    const store = new HeroStore(folder);
    if (!(await store.get(first))) stop('no such hero');
    await store.drop(first);
    break;
  }
  default:
    stop('new, list, allow, stop, spent, note or forget: see the head of src/cli.ts');
}
