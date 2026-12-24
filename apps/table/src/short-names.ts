/**
 * A figure's name for a small label: a hero by the first name, a creature by what it is, with its
 * number when the fight has several of a kind («Плетёный водонос 2» is «Водонос 2»).
 */
const ADJECTIVE = /(?:ый|ий|ой|ая|яя|ое|ее|ые|ие)$/i;
/** First names that end like a word for what somebody is like. */
const GIVEN = new Set(
  (
    'ая тая ная рая аглая юрий дмитрий василий григорий анатолий евгений валерий геннадий аркадий ' +
    'арсений виталий георгий савелий игнатий викентий иннокентий лаврентий терентий прокофий мефодий захарий сергий'
  ).split(' '),
);

/** What somebody is, before the name they are called by: «пономарь Савва» is Савва. */
const TITLES = new Set(
  (
    'капитан мастер брат сестра отец мать матушка батюшка дядя тётка тётя дед бабушка барон баронесса граф графиня ' +
    'король королева князь княгиня принц принцесса лорд леди сэр господин госпожа доктор профессор сержант лейтенант ' +
    'полковник инспектор судья староста кузнец трактирщик трактирщица страж стражник хозяин хозяйка смотритель ' +
    'смотрительница комендант рыцарь ведьма колдун монах монахиня аббат настоятель пономарь паромщик мельник лекарь ' +
    'писарь охотник купец солдат вожак атаман'
  ).split(' '),
);
const NAME = /^[А-ЯЁA-Z]/;

export function figureName(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words[words.length - 1] ?? '';
  const number = words.length > 1 && /^\d+$/.test(last) ? last : '';
  const said = number ? words.slice(0, -1) : words;
  const at = said.findIndex((word) => !ADJECTIVE.test(word) || GIVEN.has(word.toLowerCase()));
  const next = said[at + 1] ?? '';
  const called = TITLES.has((said[at] ?? '').toLowerCase()) && NAME.test(next) ? next : undefined;
  const main = called ?? said[Math.max(0, at)] ?? name;
  return `${main.slice(0, 1).toUpperCase()}${main.slice(1)}${number ? ` ${number}` : ''}`;
}
