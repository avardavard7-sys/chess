import assert from 'node:assert/strict'
import {
  сводка,
  следущая,
  темыОткрыты,
  исход,
  правило,
  тропа,
  точкаКурса,
  высотаКурса,
  подъемПути,
} from './путь.js'

const ряд = (от, до) => Array.from({ length: до - от }, (_, и) => от + и)

let с = сводка([], 400)
assert.equal(с.уровни.length, 20)
assert.equal(с.текущий, 0)
assert.deepEqual(
  с.уровни.map((у) => у.открыт),
  [true, ...Array(19).fill(false)],
)
assert.equal(сводка(ряд(0, 11), 400).уровни[1].открыт, false)
с = сводка(ряд(0, 12), 400)
assert.equal(с.уровни[0].звезды, 1)
assert.equal(с.уровни[1].открыт, true)
assert.equal(с.уровни[2].открыт, false)
assert.equal(с.текущий, 1)
assert.equal(сводка(ряд(0, 16), 400).уровни[0].звезды, 2)
assert.equal(сводка(ряд(0, 20), 400).уровни[0].звезды, 3)
с = сводка([...ряд(0, 12), ...ряд(40, 60)], 400)
assert.equal(с.уровни[2].готово, 20)
assert.equal(с.уровни[2].открыт, false)
assert.equal(с.текущий, 1)
с = сводка([3, 3, 3, -1, 999, 2.5, 'x', 4], 400)
assert.equal(с.решено, 2)
с = сводка(ряд(0, 390), 390)
assert.equal(с.уровни.length, 20)
assert.equal(с.уровни[19].размер, 10)
assert.deepEqual(с.уровни[19].пороги, [6, 8, 10])
assert.equal(с.звезд, 60)
assert.equal(с.текущий, 19)

assert.equal(следущая([0, 1, 2], сводка([0, 1, 2], 400).уровни[0]), 3)
assert.equal(следущая(ряд(0, 20), сводка(ряд(0, 20), 400).уровни[0]), -1)
assert.equal(следущая([], сводка([], 400).уровни[4]), 80)

const размеры = Array(21).fill(400)
assert.deepEqual(темыОткрыты({}, размеры), [true, ...Array(20).fill(false)])
assert.deepEqual(темыОткрыты({ 0: ряд(0, 12) }, размеры).slice(0, 3), [true, true, false])
assert.deepEqual(темыОткрыты({ 0: ряд(0, 12), 1: ряд(0, 5), 2: ряд(0, 20) }, размеры).slice(0, 4), [
  true,
  true,
  false,
  false,
])

let итог = исход(сводка(ряд(0, 11), 400), сводка(ряд(0, 12), 400))
assert.deepEqual(итог, { уровен: 1, звезды: 1, открылся: 2, последний: false })
итог = исход(сводка(ряд(0, 15), 400), сводка(ряд(0, 16), 400))
assert.deepEqual(итог, { уровен: 1, звезды: 2, открылся: 0, последний: false })
assert.equal(исход(сводка(ряд(0, 12), 400), сводка(ряд(0, 13), 400)), null)
итог = исход(сводка(ряд(0, 391), 400), сводка(ряд(0, 392), 400))
assert.equal(итог.последний, true)
assert.match(правило(сводка([], 400).уровни[0]), /12 из 20.*16.*20/)

const т = тропа(20)
assert.equal(т.точки.length, 20)
assert.ok(т.точки.every((п) => п.x >= 15 && п.x <= 85))
assert.ok(т.точки.every((п, и) => !и || п.y < т.точки[и - 1].y))
assert.ok(т.высота > т.точки[0].y)

for (let к = 0; к < 21; к++) {
  const [x, y] = точкаКурса(к)
  assert.ok(Math.abs(подъемПути(x, y) - высотаКурса(к)) < 1e-9)
  assert.ok(высотаКурса(к) >= 0.12 && высотаКурса(к) <= 0.6)
  if (к) assert.ok(высотаКурса(к) - высотаКурса(к - 1) <= 0.03)
}
assert.equal(подъемПути(0, 28), 0)
assert.equal(подъемПути(5.72, 35.55), 0)
assert.equal(подъемПути(0, 46), 0)
let скачок = 0
for (let u = -3.4; u <= 3.4; u += 0.05)
  for (let d = 32; d <= 44.8; d += 0.05)
    скачок = Math.max(скачок, Math.abs(подъемПути(u, d) - подъемПути(u + 0.05, d)))
assert.ok(скачок < 0.21, 'ступенка ' + скачок)

console.log(
  'PASS  task path: 20 levels unlock at 12/20 with 1–3 stars, themes open in order, 390-task theme, snake layout, pedestal heights',
)
