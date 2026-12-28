import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { создатЖителей, шагЖителей, прозвища, именаМест } from './жители.js'

const деревья = [
  [7, 0, 0],
  [-7, 0, 0],
  [0, 8, 0],
  [0, -8, 0],
]
const наборы = []
for (let заход = 0; заход < 40; заход++) {
  const ж = создатЖителей(Math.random, деревья, ['Алихан'], 12)
  assert.equal(ж.length, 5)
  assert.equal(new Set(ж.map((ч) => ч.name)).size, 5)
  assert.ok(ж.every((ч) => ч.name !== 'Алихан' && !/бот/i.test(ч.name + ч.status)))
  const шахматы = ж.filter((ч) => ч.роль === 'шахматы')
  assert.equal(шахматы.length, 3)
  assert.equal(шахматы.filter((ч) => ч.сила >= 3 && ч.elo >= 1400).length, 2)
  assert.equal(шахматы.filter((ч) => ч.сила <= 1 && ч.elo < 800).length, 1)
  assert.equal(ж.filter((ч) => ч.роль === 'бой').length, 1)
  assert.equal(ж.filter((ч) => ч.роль === 'гонки').length, 1)
  assert.ok(ж.every((ч) => ч.id < 0 && ч.online && ч.avatar >= 0 && ч.avatar < 12))
  наборы.push(ж.map((ч) => ч.name).join('|'))
  let шагал = 0
  for (let кадр = 0; кадр < 60 * 240; кадр++) {
    const до = ж.map((ч) => [ч.x, ч.y])
    шагЖителей(ж, 1 / 60, Math.random, деревья, { x: 0, y: -11, z: 0 })
    ж.forEach((ч, и) => {
      const сдвиг = Math.hypot(ч.x - до[и][0], ч.y - до[и][1])
      assert.ok(сдвиг < 0.05, 'рывок жителя')
      if (сдвиг > 0) шагал++
      const радиус = Math.hypot(ч.x, ч.y)
      assert.ok(радиус > 5.1 && радиус < 11, 'вне зала ' + ч.x + ' ' + ч.y)
      assert.ok(
        деревья.every(([а, б]) => Math.hypot(ч.x - а, ч.y - б) > 1.5),
        'в дереве ' + ч.x + ' ' + ч.y,
      )
    })
  }
  assert.ok(шагал > 2000)
}
assert.ok(new Set(наборы).size >= 39)
const стоит = создатЖителей(Math.random, [], [], 6)
const место = { x: стоит[0].x + 1, y: стоит[0].y, z: 0 }
const было = [стоит[0].x, стоит[0].y]
for (let кадр = 0; кадр < 600; кадр++) шагЖителей(стоит, 1 / 60, Math.random, [], место)
assert.deepEqual([стоит[0].x, стоит[0].y], было)

const комната = {
  code: 'abc123def456',
  round: 7,
  slots: [3, 9, -101, -102, -103],
  names: ['Дана', 'Ален', 'Бот 1', 'Бот 2', 'Бот 3'],
}
const первые = именаМест(комната)
assert.deepEqual(первые, именаМест(structuredClone(комната)))
assert.deepEqual(первые.slice(0, 2), ['Дана', 'Ален'])
assert.equal(new Set(первые).size, 5)
assert.ok(первые.every((имя) => !/бот/i.test(имя)))
assert.notDeepEqual(первые, именаМест({ ...комната, round: 8 }))
assert.equal(прозвища(Math.random, 4, ['x']).length, 4)

const папка = new URL('.', import.meta.url)
const клиент = readdirSync(папка).filter(
  (имя) => /\.(js|ts)$/.test(имя) && !/^(test-|тест-)/.test(имя) && имя !== 'check.mjs',
)
for (const имя of [...клиент, '../shell.html', '../style.css']) {
  const текст = readFileSync(new URL(имя, папка), 'utf8')
  assert.ok(!/(^|[^а-яёa-z])бот(а|ы|у|ом|ами|ов)?([^а-яёa-z]|$)/i.test(текст), 'слово в ' + имя)
  assert.ok(!/Игра с ИИ/.test(текст), 'надпись в ' + имя)
}
console.log('PASS five residents with new names each visit, roles 2 strong + 1 weak + air + race, safe walking, stable seat names, no forbidden words')
