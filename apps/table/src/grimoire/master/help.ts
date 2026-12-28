import { h, type Html } from '../../html.ts';
import { ink, ornament, pageHead, picture, sign } from '../kit.ts';
import { art } from '../look.ts';
import type { Desk } from './desk.ts';
import { readingWays } from './letters-ui.ts';
import { hintsLeft } from './hints.ts';
import type { Spread } from './leaves.ts';
import { hasSheets } from './sheets.ts';

/** «Памятка»: how an evening goes, what every mark of the book does, and the keys. */
const step = (text: Html): Html => h`<li><div>${text}</div></li>`;
const mark = (sample: Html, name: string, text: string): Html =>
  h`<div><dt>${sample}</dt><dd><b>${name}</b> ${text}</dd></div>`;
const key = (keys: readonly string[], text: string): Html =>
  h`<div><dt>${keys.map((x) => h`<kbd>${x}</kbd>`)}</dt><dd>${text}</dd></div>`;

export function help(desk: Desk): Spread {
  return {
    left: h`<div class="card" data-k="help-l">${pageHead('Памятка', 'Книга ведёт вечер шаг за шагом. Вот и вся наука.')}<ol class="how-goes">
      ${step(h`<b>Соберите стол.</b> На «Сборе» видно, кто играет, чьи телефоны на связи и открыт ли телевизор. Там же сажают нового героя.`)}
      ${step(h`<b>Читайте левую страницу.</b> Строки в рамке звучат вслух, мелкие только для вас.`)}
      ${step(h`<b>Показывайте правую.</b> Печать с глазом кладёт картину на стол. Ещё одно касание убирает её.`)}
      ${step(h`<b>Жмите «Дальше».</b> Оно всегда внизу левой страницы. Книга отметит открытый шаг и сама перевернёт страницу. До начала вечера она только ведёт дальше и ничего не отмечает.`)}
      ${step(h`<b>Стол решил иначе?</b> Печати внизу позовут на проверку, начнут бой, дадут отдохнуть и вручат записку.`)}
      ${step(h`<b>Ушли с дороги?</b> Закладка «Мир»: карта, места, встречные и слухи, которые можно вытянуть наугад.`)}
      ${step(h`<b>В конце одна печать.</b> «Закончить вечер» заложит ленту, запишет летопись и покажет столу итог.`)}
    </ol>
    <p class="words">${ink({ act: 'g-tab', data: { tab: 'school' } }, 'Ведёте впервые?', { mark: 'candle' })}${ink({ act: 'g-hints-back' }, hintsLeft() ? 'Начать пометки на полях сначала' : 'Вернуть пометки на полях', { mark: 'quill' })}</p>${readingWays()}</div>`,
    right: h`<div class="card" data-k="help-r">${pageHead('Что нажимается')}<dl class="marks">
      ${mark(picture(art('seal-eye')), 'Печать', 'делает большое: кладёт на стол, начинает, заканчивает.')}
      ${mark(h`<span class="ink"><span>слова</span></span>`, 'Подчёркнутые слова', 'делают малое: открывают, записывают, передают.')}
      ${mark(h`<span class="word on">слово</span>`, 'Слово в кружке', 'выбрано. Коснитесь другого, и кружок перейдёт.')}
      ${desk.campaign.mine ? mark(sign('quill'), 'Перо', 'вверху левой страницы. С ним книга пишется, без него читается и играется.') : ''}
      ${mark(h`<span class="onward mini"><i>✓</i></span>`, 'Дальше', 'отмечает шаг сыгранным и ведёт к следующему.')}
      ${mark(ornament('hand'), 'Рука', 'только листает. Сыгранного она не отмечает.')}
      ${mark(h`<span class="mini-ribbon">${picture(desk.look.ribbon())}</span>`, 'Лента', 'лежит там, где сейчас игра. Уйдёте читать вперёд, назад приведёт «Вернуться к игре».')}
      ${hasSheets(desk) ? mark(h`<span class="sheet-mark mini"><span>Листы</span></span>`, 'Бумажная закладка', 'кладёт поверх страницы листы мастера. Ещё одно касание, и вы там же, где были.') : ''}
      ${mark(h`<span class="mini-glance">${sign('eye')}</span>`, 'Маленький стол', 'внизу слева: то, что сейчас видят все.')}
    </dl>
    <h3>Клавиши</h3><dl class="keys">
      ${key(['Enter'], 'дальше')}${key(['Пробел'], 'показать картину или убрать')}${key(['←', '→'], 'листать')}${key(['Esc'], 'вернуться к шагу')}${key(['/'], 'найти в книге')}${key(['?'], 'эта памятка')}
    </dl></div>`,
  };
}
