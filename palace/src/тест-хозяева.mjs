import assert from 'node:assert/strict'
import {
  хозяин,
  именаХозяев,
  приветствие,
  репликаЭкрана,
  настрой,
  обУровне,
  ТРЕНЕРЫ,
} from './хозяева.js'

const залы = [
  'Обучение',
  'Онлайн',
  'Вдвоём',
  'Тренер',
  'Друзья',
  'Профиль',
  'Клуб',
  'Магазин',
  'Анализ',
  'Рейтинг',
  'Партии',
  'Дуэли',
  'Библиотека',
  'Школа',
  'Турниры',
  'Задачи',
  'Гонки',
  'Воздушный бой',
  'Забег',
]
const мужские = ['Тимур', 'Арман', 'Ерлан', 'Рустам', 'Павел', 'Данияр']
const запрет = /(^|[^а-яё])(бот|боты|робот|ии|нейросет|движок|искусственн)/i
for (const зал of залы) {
  const х = хозяин(зал)
  assert.ok(х, зал)
  assert.ok(х.имя.length > 2 && х.дело)
  assert.ok(Number.isInteger(х.облик) && х.облик >= 0 && х.облик <= 5)
  assert.equal(х.облик === 3, мужские.includes(х.имя), зал + ' ' + х.имя)
  assert.ok(х.привет.startsWith('Привет! Я ' + х.имя), зал)
  assert.ok(х.привет.length < 130 && х.снова.length < 90)
  assert.equal(приветствие(зал, false), х.привет)
  assert.equal(приветствие(зал, true), х.снова)
  for (const слова of [х.привет, х.снова, х.дело]) assert.ok(!запрет.test(слова), слова)
}
assert.equal(хозяин('Галерея 3'), null)
assert.equal(приветствие('Галерея 3', false), '')
assert.equal(ТРЕНЕРЫ[0].имя, 'Алия')
assert.equal(ТРЕНЕРЫ[1].имя, 'Павел')
assert.ok(ТРЕНЕРЫ[1].привет.startsWith('Привет! Я Павел, тренер'))
assert.equal(ТРЕНЕРЫ[1].облик, 3)
assert.equal(ТРЕНЕРЫ[0].облик, 0)
const имена = именаХозяев()
assert.equal(new Set(имена).size, имена.length)
assert.ok(имена.includes('Павел') && имена.includes('Мира'))
assert.ok(репликаЭкрана('Решать задачи').length > 10)
assert.equal(репликаЭкрана('Нет такого экрана'), '')
assert.equal(настрой('good'), 'да')
assert.equal(настрой('error'), 'нет')
assert.equal(настрой('warning'), 'думает')
assert.equal(настрой(''), 'говорит')
assert.equal(обУровне(null, 'Вилка'), '')
assert.match(
  обУровне({ уровен: 1, звезды: 1, открылся: 2, последний: false }, 'Вилка'),
  /Открыт уровень 2/,
)
assert.match(обУровне({ уровен: 3, звезды: 2, открылся: 0, последний: false }, 'Вилка'), /2 звезды/)
assert.match(
  обУровне({ уровен: 20, звезды: 1, открылся: 0, последний: true }, 'Вилка'),
  /«Вилка» пройдена/,
)
console.log('PASS  19 room hosts with names, looks and greetings, two trainers, no forbidden words')
