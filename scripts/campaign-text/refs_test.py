"""refs.py: what it refuses and what it changes in a book, a source and a package."""
import copy
import unittest

import refs

BOOK = {'people': [{'key': 'vera'}, {'key': 'pavel'}], 'clues': [{'key': 'card'}, {'key': 'stub'}],
        'handouts': [{'key': 'note'}], 'chapters': [
    {'key': 'first', 'number': 1, 'people': ['vera'], 'clues': ['card', 'stub'], 'handouts': ['note'], 'pages': [
        {'key': 'first-scene-1', 'check': {'line': 'Мудрость (Проницательность), Сл 10, или Сила (Атлетика), Сл 12.',
                                           'options': []}}]},
    {'key': 'second', 'number': 2, 'people': ['vera'], 'clues': [], 'handouts': [], 'pages': [],
     'guide': [{'title': 'Лист мастера: часы', 'text': 'Часы. …'}]}]}
GUIDE = [{'session': 2, 'title': 'Лист мастера: часы', 'text': 'Часы. …'}, {'session': 2, 'title': 'Иное', 'text': '…'}]


class Refs(unittest.TestCase):
    def test_a_right_file_has_no_problems(self):
        wanted = {'participants': {'second': ['vera', 'pavel']}, 'sheet': 0,
                  'checks': {'first-scene-1': [['insight', 10], ['athletics', 12]]}}
        self.assertEqual(refs.problems(wanted, BOOK, GUIDE), [])

    def test_it_refuses_what_the_book_does_not_have(self):
        wanted = {'participants': {'third': ['vera'], 'first': ['nobody']}, 'sheet': 1, 'battles': {},
                  'checks': {'first-scene-1': [['athletics', 12], ['insight', 15]], 'first-scene-9': []}}
        self.assertEqual(len(refs.problems(wanted, BOOK, GUIDE)), 7)

    def test_the_book_gets_people_buttons_and_the_sheet_on_evening_one(self):
        book = copy.deepcopy(BOOK)
        changed = refs.in_book({'participants': {'second': ['vera', 'pavel']},
                                'checks': {'first-scene-1': [['insight', 10]]}}, book, GUIDE[0])
        self.assertTrue(changed)
        self.assertEqual(book['chapters'][1]['people'], ['vera', 'pavel'])
        self.assertEqual(book['chapters'][0]['pages'][0]['check']['options'],
                         [{'check': {'kind': 'skill', 'skill': 'insight'}, 'dc': 10}])
        self.assertEqual(book['chapters'][0]['guide'][0]['title'], 'Лист мастера: часы')
        self.assertNotIn('guide', book['chapters'][1])
        self.assertFalse(refs.in_book({}, book, GUIDE[0]))

    def test_a_loose_fight_gets_its_evening_and_none_is_lost(self):
        book = copy.deepcopy(BOOK)
        book['chapters'][0]['encounters'], book['looseEncounters'] = ['gate'], ['bridge', 'yard']
        wanted = {'fights': {'second': ['bridge']}}
        self.assertEqual(refs.problems(wanted, book, GUIDE), [])
        self.assertTrue(refs.in_book(wanted, book, None))
        self.assertEqual([c['encounters'] for c in book['chapters']], [['gate'], ['bridge']])
        self.assertEqual(book['looseEncounters'], ['yard'])
        wrong = {'fights': {'first': [], 'second': ['bridge', 'bridge', 'tower'], 'third': []}}
        self.assertEqual(len(refs.problems(wrong, book, GUIDE)), 4)

    def test_a_package_follows_only_its_own_evening(self):
        package = {'situations': [{'key': 'first', 'participants': ['vera']}, {'key': 'first-scene-1', 'participants': ['vera']},
                                  {'key': 'second', 'participants': ['vera']}]}
        self.assertTrue(refs.in_package({'participants': {'first': ['vera', 'pavel']}},
                                        {'first': {'people': ['vera']}}, package))
        self.assertEqual([s['participants'] for s in package['situations']],
                         [['vera', 'pavel'], ['vera', 'pavel'], ['vera']])

    def test_a_clue_moves_to_another_evening_and_is_never_lost(self):
        self.assertEqual(refs.problems({'clues': {'first': ['card']}}, BOOK, GUIDE),
                         ["clues: 'stub' is left on no evening"])
        wanted = {'clues': {'first': ['card'], 'second': ['stub']}, 'handouts': {'first': [], 'second': ['note']}}
        self.assertEqual(refs.problems(wanted, BOOK, GUIDE), [])
        book = copy.deepcopy(BOOK)
        self.assertTrue(refs.in_book(wanted, book, None))
        self.assertEqual([(c['clues'], c['handouts']) for c in book['chapters']],
                         [(['card'], []), (['stub'], ['note'])])
        source = [{'key': 'first', 'clues': ['card', 'stub'], 'handouts': ['note']}]
        self.assertTrue(refs.in_source(wanted, source))
        self.assertEqual(source[0], {'key': 'first', 'clues': ['card'], 'handouts': []})
        package = {'situations': [{'key': 'first-scene-1', 'clueKeys': ['card', 'stub']},
                                  {'key': 'second', 'clueKeys': []}]}
        old = {c['key']: {'people': c['people'], 'clues': c['clues']} for c in BOOK['chapters']}
        self.assertTrue(refs.in_package(wanted, old, package))
        self.assertEqual([s['clueKeys'] for s in package['situations']], [['card'], ['stub']])

    def test_a_clue_lies_in_another_place_in_every_copy(self):
        wanted = {'places': {'card': 'attic'}}
        self.assertEqual(refs.problems(wanted, BOOK, GUIDE, {'attic'}), [])
        self.assertEqual(refs.problems({'places': {'card': 'moon', 'nail': 'attic'}}, BOOK, GUIDE, {'attic'}),
                         ["places.card: no place 'moon'", 'places.nail: no such clue'])
        source = [{'key': 'card', 'location': 'hall', 'discovery': '…'}]
        self.assertTrue(refs.in_source(wanted, source))
        self.assertEqual(source[0]['location'], 'attic')
        # A children's book tells a clue without `discovery`; a room of the same key is no clue.
        self.assertTrue(refs.in_source(wanted, [{'key': 'card', 'location': 'hall', 'statement': '…'}]))
        self.assertFalse(refs.in_source(wanted, [{'key': 'card', 'location': 'hall', 'use': '…'}]))
        book = copy.deepcopy(BOOK)
        book['clues'][0]['place'] = 'hall'
        self.assertTrue(refs.in_book(wanted, book, None))
        self.assertEqual(book['clues'][0]['place'], 'attic')
        package = {'entities': [{'key': 'e-card', 'placement': {'location': 'hall', 'since': None}},
                                {'key': 'card', 'placement': {'location': 'hall', 'since': None}}]}
        self.assertTrue(refs.in_package(wanted, {}, package))
        self.assertEqual([e['placement']['location'] for e in package['entities']], ['attic', 'hall'])

    def test_a_scene_takes_as_long_as_it_takes_in_the_source_and_the_book(self):
        wanted = {'minutes': {'first': [55]}}
        self.assertEqual(refs.problems(wanted, BOOK, GUIDE), [])
        self.assertEqual(len(refs.problems({'minutes': {'first': [55, 20], 'second': [1], 'third': [30]}}, BOOK, GUIDE)), 3)
        book, source = copy.deepcopy(BOOK), [{'key': 'first', 'scenes': [{'title': '…', 'minutes': 35}]}]
        self.assertTrue(refs.in_book(wanted, book, None))
        self.assertEqual(book['chapters'][0]['pages'][0]['minutes'], 55)
        self.assertTrue(refs.in_source(wanted, source))
        self.assertEqual(source[0]['scenes'][0]['minutes'], 55)
        self.assertFalse(refs.in_source(wanted, source))
        self.assertEqual(refs.in_page([21, 62], 'Сцена 1 · 35 минут</div> Сцена 2 · 40 минут, 180 минут'),
                         'Сцена 1 · 21 минута</div> Сцена 2 · 62 минуты, 180 минут')

    def test_an_evening_that_tells_its_time_in_words_keeps_its_word(self):
        book = copy.deepcopy(BOOK)
        book['chapters'][0]['duration'] = 'Около двух с половиной часов с двумя паузами'
        self.assertEqual(refs.problems({'minutes': {'first': [110]}}, book, GUIDE), [])
        self.assertEqual(len(refs.problems({'minutes': {'first': [60]}}, book, GUIDE)), 1)
        self.assertTrue(refs.told_right(135, 'Около двух часов игры') and not refs.told_right(150, 'Около двух часов игры'))
        self.assertEqual(refs.in_page([35], 'Эпизод 1 · около 60 минут</span>'), 'Эпизод 1 · около 35 минут</span>')

    def test_a_scene_names_its_people_in_their_case_forms(self):
        book = {'people': [{'key': 'marta', 'name': 'Марта Осеева'}, {'key': 'pavel', 'name': 'Павел Ремиз'},
                           {'key': 'smith', 'name': 'Кузнец Егор'}],
                'chapters': [{'pages': [{'text': 'Марты нет. Павел ждёт Осееву, кузнец молчит.'},
                                        {'text': 'Егора позвали. Марта Осеева молчит. Кузнец ушёл.'}]}]}
        self.assertEqual(refs.names_in(book), [
            [{'person': 'marta', 'words': ['Марты', 'Осееву']}, {'person': 'pavel', 'words': ['Павел']}],
            [{'person': 'marta', 'words': ['Марта', 'Осеева']}, {'person': 'smith', 'words': ['Егора']}]])

    def test_a_name_whole_is_not_another_persons_case_form(self):
        book = {'people': [{'key': 'bela', 'name': 'Бела Косая'}, {'key': 'pika', 'name': 'Пика Белая Кромка'}],
                'chapters': [{'pages': [{'text': 'Бела кивает. Кромки не видно, Беле всё равно.'}]}]}
        self.assertEqual(refs.names_in(book), [[{'person': 'bela', 'words': ['Бела', 'Беле']},
                                                {'person': 'pika', 'words': ['Кромки']}]])

    def test_a_file_keeps_its_shape(self):
        self.assertEqual(refs.write({'a': [1]}, '{"a":[2]}'), '{"a":[1]}')
        self.assertEqual(refs.write({'a': 1}, '{\n  "a": 2\n}\n'), '{\n  "a": 1\n}\n')


if __name__ == '__main__':
    unittest.main()
