"""Tests of the layer rules (`layers.py`): each rule on a book of a few lines.

Run with `pnpm run campaigns:text:test`.
"""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import audit  # noqa: E402
import layers  # noqa: E402

SRC = Path('/book/source')


def rules(findings) -> list[str]:
    return [f[0] for f in findings]


def evening(number: int, **more) -> dict:
    return {'number': number, 'title': f'Вечер {number}', 'scenes': [], **more}


class Evenings(unittest.TestCase):
    def test_played_order_and_what_is_in_play(self):
        data = {
            SRC / 'sessions-2.json': [evening(3, handouts=['map'])],
            SRC / 'sessions-1.json': [
                evening(1, clues=['ash'], scenes=[{'steps': [{'kind': 'clue', 'handout': 'note'}]}]),
                evening(2, steps=[{'kind': 'clue', 'clue': 'ash'}]),
            ],
            SRC / 'cast.json': {'heroes': []},
        }
        told = layers.evenings(data)
        self.assertEqual([e['number'] for _p, _i, e in told], [1, 2, 3])
        self.assertEqual(dict(layers.in_play(told)), {'ash': {1, 2}, 'note': {1}, 'map': {3}})


class CopyDrift(unittest.TestCase):
    def found(self, data, book, packages):
        return list(layers.copy_findings(data, (set(book), [set(p) for p in packages]), audit.strings))

    def test_story_text_missing_from_the_book(self):
        data = {SRC / 'sessions-1.json': [evening(1, goal='Найти мост.', readAloud='Туман над рекой.')]}
        found = self.found(data, {'Вечер 1', 'Найти мост.'}, [])
        self.assertEqual([(f[0], f[2]) for f in found], [('copy-drift', '[0].readAloud')])

    def test_world_text_stands_in_every_package(self):
        data = {SRC / 'items.json': [{'key': 'rope', 'name': 'Верёвка', 'description': 'Сорок шагов.',
                                      'use': 'Не копируется.'}]}
        whole = {'Верёвка', 'Сорок шагов.'}
        self.assertEqual(self.found(data, set(), [whole, whole]), [])
        self.assertEqual(rules(self.found(data, set(), [whole, {'Верёвка'}])), ['copy-drift'])
        self.assertEqual(rules(self.found(data, set(), [{'Верёвка'}, {'Верёвка'}])), ['copy-drift'])

    def test_a_hero_card_and_an_unlisted_file_are_not_copies(self):
        data = {
            SRC / 'cast.json': {'heroes': [{'key': 'h', 'role': 'Плут порта'}], 'npcs': [{'key': 'n', 'want': 'Тишины.'}]},
            SRC / 'case.json': {'solution': 'Нигде не стоит.'},
        }
        self.assertEqual(self.found(data, {'Тишины.'}, []), [])


class HeroClass(unittest.TestCase):
    def found(self, hero: dict, build: str):
        with tempfile.TemporaryDirectory() as home:
            src = Path(home) / 'source'
            sheets = Path(home) / 'assets/table-editions'
            sheets.mkdir(parents=True)
            (sheets / 'heroes.json').write_text(json.dumps({'heroes': {hero['key']: {'build': build}}}), 'utf-8')
            data = {src / 'cast.json': {'heroes': [hero], 'npcs': []}}
            return list(layers.class_findings(src, data, audit.strings))

    def test_another_class_on_the_card(self):
        found = self.found({'key': 'h', 'role': 'Жрица маяка', 'hook': 'Ты держишь огонь.'}, 'wizard-scholar')
        self.assertEqual([(f[0], f[2]) for f in found], [('hero-class-word', '.heroes[0].role')])

    def test_own_class_and_no_class_pass(self):
        self.assertEqual(self.found({'key': 'h', 'role': 'Волшебница архива'}, 'wizard-scholar'), [])
        self.assertEqual(self.found({'key': 'h', 'role': 'Смотритель маяка'}, 'wizard-scholar'), [])


class CheckDifficulty(unittest.TestCase):
    def found(self, check, steps):
        return list(layers.scene_findings([(SRC / 'sessions-1.json', 0, evening(1, scenes=[{'check': check, 'steps': steps}]))]))

    def test_a_difficulty_the_steps_do_not_name(self):
        found = self.found('Ловкость Сл 13 или Сила Сл 15.', [{'kind': 'roll', 'text': 'Ловкость Сл 13.'}])
        self.assertEqual([(f[0], f[2]) for f in found], [('check-dc-script', '[0].scenes[0].check')])
        self.assertIn('Сл 15', found[0][3])

    def test_named_in_a_topic_or_no_script_at_all(self):
        steps = [{'kind': 'talk', 'topics': [{'ask': 'Как пройти?', 'say': 'Через стену, Сл 15.'}]},
                 {'kind': 'roll', 'text': 'Ловкость Сл 13, а кто хочет — Сл 10 с помехой.'}]
        self.assertEqual(self.found('Ловкость Сл 13 или Сила Сл 15.', steps), [])
        self.assertEqual(self.found('Ловкость Сл 13.', []), [])


class RollOrder(unittest.TestCase):
    def found(self, *steps):
        told = [(SRC / 'sessions-1.json', 0, evening(1, scenes=[{'steps': list(steps)}]))]
        return [(f[0], f[2]) for f in layers.scene_findings(told)]

    def test_a_step_that_hangs_on_a_roll_not_yet_asked_for(self):
        roll = {'kind': 'roll', 'text': 'Харизма (Убеждение) Сл 12.'}
        given = {'kind': 'clue', 'when': 'Если список отдали — при успехе проверки.'}
        self.assertEqual(self.found(given, roll),
                         [('outcome-before-roll', '[0].scenes[0].steps[0].when')])
        self.assertEqual(self.found(roll, given), [])

    def test_success_of_something_else_and_a_scene_without_a_roll(self):
        self.assertEqual(self.found({'kind': 'do', 'when': 'Если спросят об успехе книги.'},
                                    {'kind': 'roll', 'text': 'Сл 12.'}), [])
        self.assertEqual(self.found({'kind': 'do', 'when': 'Если проверка не удалась.'}), [])

    def test_a_step_that_sends_to_the_prose_nobody_shows(self):
        self.assertEqual(self.found({'kind': 'talk', 'text': 'Назовите столу правила из прозы сцены.'},
                                    {'kind': 'do', 'text': 'Ответьте словами, что в тексте сцены.'}),
                         [('step-points-at-prose', '[0].scenes[0].steps[0]'),
                          ('step-points-at-prose', '[0].scenes[0].steps[1]')])
        self.assertEqual(self.found({'kind': 'do', 'text': 'Провал — на карточке проверки.'}), [])


class Props(unittest.TestCase):
    def found(self, handouts, clues, told):
        data = {SRC / 'handouts.json': handouts, SRC / 'clues.json': clues,
                **{SRC / f'sessions-{n}.json': [e] for n, e in enumerate(told, 1)}}
        return list(layers.prop_findings(SRC, data, layers.in_play(layers.evenings(data))))

    def test_nothing_refers_to_it(self):
        found = self.found([{'key': 'map', 'title': 'Карта'}], [{'key': 'ash', 'name': 'Зола'}],
                           [evening(1, clues=['ash'])])
        self.assertEqual(rules(found), ['handout-unused'])

    def test_yesterday_in_a_name_played_on_two_evenings(self):
        handouts = [{'key': 'order', 'title': 'Вчерашний приказ'}, {'key': 'menu', 'title': 'Завтрак в «Гусе»'},
                    {'key': 'card', 'title': 'Завтрашняя карточка'}]
        told = [evening(1, handouts=['order', 'menu', 'card']), evening(4, handouts=['order', 'menu'])]
        found = self.found(handouts, [], told)
        self.assertEqual([(f[0], f[2]) for f in found], [('title-relative-day', '[0].title')])

    def test_given_before_the_evening_its_unlock_names(self):
        handouts = [{'key': 'bill', 'title': 'Счёт', 'unlock': 'Вечер 3, сцена 2: когда сейф открыт.'},
                    {'key': 'form', 'title': 'Бланк', 'unlock': 'Можно дать в вечере 2 или позднее.'},
                    {'key': 'plan', 'title': 'План', 'unlock': 'Обязательно доступен к концу вечера 3.'}]
        told = [evening(1, handouts=['form', 'plan']), evening(2, scenes=[{'steps': [{'kind': 'clue', 'handout': 'bill'}]}])]
        found = self.found(handouts, [], told)
        self.assertEqual([(f[0], f[2]) for f in found],
                         [('handout-before-unlock', '[0].unlock'), ('handout-before-unlock', '[1].unlock')])


class Buttons(unittest.TestCase):
    def found(self, *steps):
        data = {
            SRC / 'handouts.json': [{'key': 'note', 'title': 'Записка'}],
            SRC / 'clues.json': [{'key': 'ash', 'name': 'Пепел'}],
            SRC / 'sessions-1.json': [evening(1, scenes=[{'steps': list(steps)}])],
        }
        return list(layers.button_findings(SRC, data, layers.evenings(data)))

    def test_a_handout_told_of_and_not_carried(self):
        found = self.found({'kind': 'clue', 'clue': 'ash', 'text': 'Пепел тёплый. Выдайте раздатку «Записка».'})
        self.assertEqual([(f[0], f[2]) for f in found],
                         [('handout-no-button', '[0].scenes[0].steps[0]'), ('prop-no-step', '[0]')])

    def test_carried_or_only_named(self):
        gives = {'kind': 'clue', 'clue': 'ash', 'handout': 'note', 'text': 'Выдайте раздатку «Записка».'}
        names = {'kind': 'do', 'text': 'Дайте столу подумать. «Записка» лежит на виду.'}
        reads = {'kind': 'do', 'text': 'Раздайте игрокам двери с листа «Записка».'}
        self.assertEqual(self.found(gives, names, reads), [])

    def test_a_roll_does_not_show_its_handout(self):
        found = self.found({'kind': 'roll', 'clue': 'ash', 'handout': 'note', 'text': 'Сл 13.'})
        self.assertEqual(rules(found), ['handout-no-button'])

    def test_a_find_no_step_gives(self):
        found = self.found({'kind': 'do', 'handout': 'note', 'text': 'Дайте раздатку.'})
        self.assertEqual([(f[0], f[1].name) for f in found], [('prop-no-step', 'clues.json')])


class FreeChecks(unittest.TestCase):
    def test_count_and_ratchet(self):
        data = {SRC / 'sessions-1.json': [evening(1, scenes=[
            {'check': 'Сила Сл 12. Без броска: заплатить паромщику.'}, {'check': 'Мудрость Сл 14.'}, {}])]}
        self.assertEqual(layers.free_checks(data), (1, 2))
        counted = {'a/more': (3, 9), 'a/same': (2, 9), 'a/fewer': (1, 9), 'a/new': (1, 4)}
        allowed = {'a/more': 2, 'a/same': 2, 'a/fewer': 2}
        found = {camp: rule for camp, rule, _where, _detail in layers.free_findings(counted, allowed)}
        self.assertEqual(found, {'a/more': 'free-check-added', 'a/fewer': 'free-check-baseline',
                                 'a/new': 'free-check-added'})

    def test_the_file_matches_the_library(self):
        counted = {}
        for camp, src in audit.sources():
            if not camp.startswith(audit.BOOK_ONLY):
                counted[camp] = layers.free_checks({p: json.loads(p.read_text('utf-8')) for p in src.glob('*.json')})
        self.assertEqual(list(layers.free_findings(counted, layers.baseline())), [])
        self.assertEqual(sorted(layers.baseline()), sorted(counted))


class Records(unittest.TestCase):
    def test_records_under_a_reference_name_are_read(self):
        # `people` names references in a scene and holds the passers-by in the pocket.
        pocket = {'people': [{'name': 'Агнесса', 'look': 'В плаще.'}], 'clues': ['ash', 'bell']}
        self.assertEqual([(path, text) for path, _, text in audit.strings(pocket)],
                         [('.people[0].name', 'Агнесса'), ('.people[0].look', 'В плаще.')])


class SheetTables(unittest.TestCase):
    def told(self, text: str) -> list[str]:
        return [problem.split(':')[0].split(',')[0] for problem in layers.table_problems(text)]

    def test_a_table_the_client_draws(self):
        self.assertEqual(self.told('ЧАСЫ\nВечер | Часовщики | Артель\n1 | 1 | 1\n2 | 2 | 4\nСтрока.'), [])
        self.assertEqual(self.told('Из ста ночей, героев | 3 | 4\nОбычная | 70 | 75\nБеспечная | 40 | 40'), [])
        self.assertEqual(self.told('ПЕРВАЯ | эхо | тень\nЭХО | пожар | уголёк\nТЕНЬ | дым | зола'), [])

    def test_rows_that_stay_plain_lines(self):
        self.assertEqual(len(self.told('Кто | Что делает\nВанда | ведёт\nРоман | называет')), 1)
        self.assertEqual(len(self.told('А | Б | В\n1 | 2 | 3')), 1)

    def test_a_table_without_its_heading(self):
        self.assertEqual(self.told('вечер 4 | считать | ни разу\nвечер 5 | сидеть | семечко\nвечер 6 | просить | суп'),
                         ['у таблицы нет строки заголовков'])
        self.assertEqual(self.told('СОРВАНА: крикнули «стой» | +1 | фишка\nУКРАДЕНА: отдали | 0 | —\nТОЧНО: знали | −1 | —'),
                         ['у таблицы нет строки заголовков'])

    def test_two_tables_in_a_row(self):
        text = 'РАССТОЯНИЕ | 5 | 9\nЛента | 0 | +4\nРОСТ | 4 | 8\nЩель | 0 | +2'
        self.assertEqual(self.told(text), ['две таблицы подряд сольются в одну'])


class ShelfBook(unittest.TestCase):
    def test_a_page_is_a_scene(self):
        book = {'chapters': [{'readAloud': 'Дорога идёт в гору.', 'pages': [{'readAloud': 'Коротко.'}, {}]}]}
        found = list(layers.book_scene_findings(Path('/shelf/book.json'), book))
        self.assertEqual([(f[0], f[2]) for f in found],
                         [('short-scene-readAloud', '.chapters[0].pages[0].readAloud'),
                          ('scene-no-read-aloud', '.chapters[0].pages[1].readAloud')])

    def test_the_audit_reads_the_books_without_sources(self):
        names = [camp for camp, _ in audit.sources()]
        self.assertIn('shelf/broken-wheel', names)
        self.assertIn('shelf/ravenford', names)


if __name__ == '__main__':
    unittest.main()
