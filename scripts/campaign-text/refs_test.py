"""refs.py: what it refuses and what it changes in a book, a source and a package."""
import copy
import unittest

import refs

BOOK = {'people': [{'key': 'vera'}, {'key': 'pavel'}], 'chapters': [
    {'key': 'first', 'number': 1, 'people': ['vera'], 'pages': [
        {'key': 'first-scene-1', 'check': {'line': 'Мудрость (Проницательность), Сл 10, или Сила (Атлетика), Сл 12.',
                                           'options': []}}]},
    {'key': 'second', 'number': 2, 'people': ['vera'], 'pages': [],
     'guide': [{'title': 'Лист мастера: часы', 'text': 'Часы. …'}]}]}
GUIDE = [{'session': 2, 'title': 'Лист мастера: часы', 'text': 'Часы. …'}, {'session': 2, 'title': 'Иное', 'text': '…'}]


class Refs(unittest.TestCase):
    def test_a_right_file_has_no_problems(self):
        wanted = {'participants': {'second': ['vera', 'pavel']}, 'sheet': 0,
                  'checks': {'first-scene-1': [['insight', 10], ['athletics', 12]]}}
        self.assertEqual(refs.problems(wanted, BOOK, GUIDE), [])

    def test_it_refuses_what_the_book_does_not_have(self):
        wanted = {'participants': {'third': ['vera'], 'first': ['nobody']}, 'sheet': 1, 'fights': {},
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

    def test_a_package_follows_only_its_own_evening(self):
        package = {'situations': [{'key': 'first', 'participants': ['vera']}, {'key': 'first-scene-1', 'participants': ['vera']},
                                  {'key': 'second', 'participants': ['vera']}]}
        self.assertTrue(refs.in_package({'participants': {'first': ['vera', 'pavel']}},
                                        {'first': ['vera']}, package))
        self.assertEqual([s['participants'] for s in package['situations']],
                         [['vera', 'pavel'], ['vera', 'pavel'], ['vera']])

    def test_a_scene_names_its_people_in_their_case_forms(self):
        book = {'people': [{'key': 'marta', 'name': 'Марта Осеева'}, {'key': 'pavel', 'name': 'Павел Ремиз'},
                           {'key': 'smith', 'name': 'Кузнец Егор'}],
                'chapters': [{'pages': [{'text': 'Марты нет. Павел ждёт Осееву, кузнец молчит.'},
                                        {'text': 'Егора позвали. Марта Осеева молчит. Кузнец ушёл.'}]}]}
        self.assertEqual(refs.names_in(book), [
            [{'person': 'marta', 'words': ['Марты', 'Осееву']}, {'person': 'pavel', 'words': ['Павел']}],
            [{'person': 'marta', 'words': ['Марта', 'Осеева']}, {'person': 'smith', 'words': ['Егора']}]])

    def test_a_file_keeps_its_shape(self):
        self.assertEqual(refs.write({'a': [1]}, '{"a":[2]}'), '{"a":[1]}')
        self.assertEqual(refs.write({'a': 1}, '{\n  "a": 2\n}\n'), '{\n  "a": 1\n}\n')


if __name__ == '__main__':
    unittest.main()
