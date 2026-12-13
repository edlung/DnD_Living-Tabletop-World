"""Regression cases for the words a DM may read verbatim. No campaign data is changed."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import audit


class NarrationTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.campaign = 'test'

    def findings(self, filename, data):
        (self.root / filename).write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        with patch.object(audit, 'sources', return_value=[(self.campaign, self.root)]):
            hits, examples = audit.audit()
        return hits[self.campaign], examples

    def test_directions_after_dialogue_keep_the_original_offset(self):
        passage = 'Торговка говорит «Спросите у хозяина». ' * 10
        hits, examples = self.findings('act-1.json', [{
            'end': passage + 'Запишите ответ.',
            'dmNote': 'Спросите, что решили игроки.',
        }])
        self.assertEqual(hits, {'read-aloud-direction': 1})
        self.assertIn('Запишите ответ.', examples['read-aloud-direction'][0][2])

    def test_alternate_endings_are_notes_not_boxed_speeches(self):
        hits, _ = self.findings('table-routes.json', {'refusal': {'ending': 'Спросите игроков.'}})
        self.assertEqual(hits, {})

    def test_speaker_can_request_something_but_not_read_a_placeholder(self):
        hits, _ = self.findings('sessions-4.json', [
            {'ending': 'За дверью звучат шаги. ' * 12 + '«Спросите у порога». '},
            {'ending': 'Кассир сверяет лист. ' * 17 + '«Пай — [Курс]».'},
        ])
        self.assertEqual(hits, {'read-aloud-placeholder': 1})

    def test_blank_entries_and_missing_quotes_are_distinct_from_pauses(self):
        play = 'Запишите на листе Е __, Т __. ' * 22
        play += '«Я… не помню его имени». «Останьтесь ещё на минуту». '
        hits, _ = self.findings('act-1.json', {'scenes': [
            {'play': play + '«Подождите…»'},
            {'play': play + '«Утро. Е __, Т __». '},
            {'play': play + '«Он сказал „…“ при свидетелях». '},
        ]})
        self.assertEqual(hits, {'read-aloud-placeholder': 2})

    def test_dialogue_in_chapter_alternatives_has_to_be_speakable(self):
        note = 'Запишите [Имя]. Спросите, кто его видел. «Меня зовут [Имя]».'
        guide = [{'session': 3, 'title': 'У ворот', 'text': note}]
        hits, _ = self.findings('table-guide.json', guide)
        self.assertEqual(hits, {'read-aloud-placeholder': 1})

    def test_builtin_notes_can_have_private_directions_but_no_blank_dialogue(self):
        self.campaign = 'builtin/test'
        page = {'voice': 'players', 'note': 'Спросите имя. «Меня зовут __».'}
        hits, _ = self.findings('book.json', {'chapters': [{'pages': [page]}]})
        self.assertEqual(hits, {'read-aloud-placeholder': 1})

    def test_player_agency_and_mechanics_also_apply_to_endings(self):
        hits, _ = self.findings('sessions-2.json', [{
            'ending': 'Тени становятся длиннее. ' * 17 + 'Вы соглашаетесь. Проверка завершена.',
        }])
        self.assertEqual(hits, {'player-agency': 1, 'player-mechanics': 1})

    def test_built_in_book_pages_and_cue_text_are_separate(self):
        self.campaign = 'builtin/test'
        hits, _ = self.findings('book.json', {'chapters': [{'pages': [
            {'voice': 'players', 'text': 'Ведущий читает один исход.'},
            {'voice': 'dm', 'text': 'Ведущий читает один исход.'},
        ], 'guide': [{'text': 'Спросите игроков.'}]}]})
        self.assertEqual(hits, {'read-aloud-direction': 1})

    def test_location_and_clue_prose_are_distinct_from_private_notes(self):
        hits, _ = self.findings('world.json', {
            'locations': [{'description': 'Эхо возвращается со двора. ' * 8 + 'Спросите игроков.'}],
            'description': 'Ведущий читает подходящую ветку.',
            'appearance': 'Бумага пожелтела по краю. ' * 5 + 'Вы решаете промолчать.',
            'truth': 'Запишите ответ.',
        })
        self.assertEqual(hits, {'read-aloud-direction': 1, 'player-agency': 1})

    def test_dialogue_and_outcomes_leave_substitutions_to_the_dm(self):
        play = 'Запишите [К] на доске. ' * 25 + '«Сегодня торги закрыты». «За вами целый квартал».'
        hits, _ = self.findings('world.json', {
            'scenes': [{'play': play}, {'play': play + ' «Касса — [К]».'}],
            'endings': [{'requires': 'Определите [Н].', 'outcome': '[Н] подходит к мосту.'}],
            'dmNote': 'Покажите раздатку ``.',
        })
        self.assertEqual(hits, {'read-aloud-placeholder': 2, 'markup-in-prose': 1})

    def test_invalid_json_is_not_a_clean_audit(self):
        (self.root / 'act-1.json').write_text('{', encoding='utf-8')
        with patch.object(audit, 'sources', return_value=[(self.campaign, self.root)]):
            with self.assertRaisesRegex(ValueError, 'act-1.json'):
                audit.audit()

    def test_long_dm_notes_need_paragraphs_without_shortening_the_rules(self):
        paragraph = ('Дождитесь решения группы. ' * 100).strip()
        hits, examples = self.findings('sessions-4.json', [
            {'dmNote': paragraph + '\n\nДальше. ' + paragraph},
            {'dmNote': paragraph + '\n\n' + paragraph},
        ])
        self.assertEqual(hits, {'dm-note-paragraph': 1})
        self.assertIn('Дальше.', examples['dm-note-paragraph'][0][2])

    def test_built_in_page_notes_use_the_same_limit_as_chapter_notes(self):
        self.campaign = 'builtin/test'
        paragraph = ('Дождитесь решения группы. ' * 101).strip()
        hits, _ = self.findings('book.json', {'chapters': [{'pages': [
            {'voice': 'players', 'text': 'Капля падает на стекло.', 'note': paragraph},
        ]}]})
        self.assertEqual(hits, {'dm-note-paragraph': 1})


if __name__ == '__main__':
    unittest.main()
