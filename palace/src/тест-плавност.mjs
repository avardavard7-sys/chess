import assert from 'node:assert/strict'
import { Сглаживание, шагОтправки, ближние } from './плавност.js'
import { step } from './server.js'

function случайный(зерно) {
  return () => (зерно = (Math.imul(зерно, 1664525) + 1013904223) >>> 0) / 4294967296
}
function прогон(шаг, потери, дрожание) {
  const случай = случайный(77)
  const гладкие = new Сглаживание()
  const путь = (t) => {
    const фаза = Math.floor(t / 7000) % 2
    const доля = (t % 7000) / 7000
    return фаза ? { x: 14 - 28 * доля, y: 3 * Math.sin(доля * 2 * Math.PI), z: 0 } : { x: -14 + 28 * доля, y: 0, z: 0 }
  }
  const очеред = []
  for (let t = 0; t < 40000; t += шаг) {
    if (случай() < потери) continue
    очеред.push({ приход: t + 40 + случай() * дрожание, метка: t, ...путь(t), face: 0 })
  }
  очеред.sort((а, б) => а.приход - б.приход)
  let прошлая = null,
    старая = null,
    худший = 0,
    худшийСтарый = 0,
    стоп = 0,
    кадров = 0,
    отставание = 0
  for (let сейчас = 0; сейчас < 40000; сейчас += 1000 / 60) {
    while (очеред.length && очеред[0].приход <= сейчас) {
      const п = очеред.shift()
      гладкие.принят('а', п, п.приход, п.метка)
      старая ??= { x: п.x, y: п.y }
      старая.цель = п
    }
    const точка = гладкие.взят('а', сейчас)
    if (!точка || сейчас < 3000) {
      прошлая = точка
      continue
    }
    кадров++
    if (прошлая) {
      const сдвиг = Math.hypot(точка.x - прошлая.x, точка.y - прошлая.y)
      худший = Math.max(худший, сдвиг)
      if (сдвиг < 0.004) стоп++
    }
    const было = { ...старая }
    const к = 1 - Math.exp(-13 / 60)
    старая.x += (старая.цель.x - старая.x) * к
    старая.y += (старая.цель.y - старая.y) * к
    худшийСтарый = Math.max(худшийСтарый, Math.hypot(старая.x - было.x, старая.y - было.y))
    const верно = путь(сейчас)
    отставание = Math.max(отставание, Math.hypot(точка.x - верно.x, точка.y - верно.y))
    прошлая = точка
  }
  return { худший, худшийСтарый, стоп: стоп / кадров, отставание }
}
const ровно = 4.1 / 60
for (const [шаг, потери, дрожание] of [
  [150, 0, 30],
  [150, 0.05, 90],
  [310, 0.05, 90],
  [624, 0.03, 120],
]) {
  const итог = прогон(шаг, потери, дрожание)
  assert.ok(итог.худший < ровно * (шаг > 400 ? 4.5 : 2.6), 'рывок ' + шаг + ' ' + итог.худший)
  assert.ok(итог.стоп < 0.03, 'замирания ' + шаг + ' ' + итог.стоп)
  assert.ok(итог.худшийСтарый > итог.худший * 1.5, 'лучше прежнего ' + шаг)
  assert.ok(итог.отставание < 4.1 * ((шаг * 1.12 + 420) / 1000) + 1.2, 'отставание ' + шаг + ' ' + итог.отставание)
}
const поворот = new Сглаживание()
поворот.принят('б', { x: 0, y: 0, z: 0, face: 3.1 }, 0, 0)
поворот.принят('б', { x: 1, y: 0, z: 0, face: -3.1 }, 200, 200)
const серед = поворот.взят('б', 200 + 90 + 100)
assert.ok(Math.abs(Math.abs(серед.face) - Math.PI) < 0.1)
поворот.принят('б', { x: 40, y: 0, z: 8, face: 0 }, 400, 400)
assert.equal(поворот.взят('б', 1700).x, 40)
assert.equal(поворот.взят('б', 9000), null)

for (let люди = 1; люди <= 48; люди++) {
  const вСекунду = (люди * 1000) / шагОтправки(люди)
  assert.ok(вСекунду <= 77.5, 'поток ' + люди)
  assert.ok(шагОтправки(люди) >= 150)
}
assert.equal(шагОтправки(3, true), 110)

const я = { x: 0, y: 0, z: 0 }
const толпа = Array.from({ length: 47 }, (_, и) => ({
  uid: 'u' + String(и).padStart(2, '0'),
  x: и + 1,
  y: 0,
  z: и % 3 === 0 ? 8 : 0,
}))
const выбор = ближние(я, толпа, 12, new Set(['u46']), new Set())
assert.equal(выбор.length, 12)
assert.ok(выбор.includes('u46'))
assert.ok(выбор.includes('u01') && !выбор.includes('u40'))
const второй = ближние(я, толпа, 12, new Set(['u46']), new Set(выбор))
assert.deepEqual([...второй].sort(), [...выбор].sort())

let зал = {},
  время = 1000000
const вход = (и, op = 'join', extra = {}) => {
  const итог = step(
    { room: structuredClone(зал), name: 'Ученик' + и, elo: 900, blocks: [] },
    'uid' + и,
    { op, ...extra },
    (время += 200),
  )
  if (итог.update) зал = итог.nextroom
  return итог
}
let вошло = 0,
  отказ = 0
for (let и = 1; и <= 100; и++) {
  try {
    вход(и)
    вошло++
  } catch (ошибка) {
    assert.match(ошибка.message, /Зал заполнен/)
    отказ++
  }
}
assert.equal(вошло, 48)
assert.equal(отказ, 52)
const начало = performance.now()
let вызовов = 0
for (let круг = 0; круг < 6; круг++)
  for (let и = 1; и <= 48; и++) {
    const итог = вход(и, 'sync', { pos: { x: (и % 9) - 4, y: -6, z: 0, face: 0, avatar: и % 6 } })
    assert.equal(итог.view.users.filter((п) => п.online).length, 48)
    вызовов++
  }
const наВызов = (performance.now() - начало) / вызовов
assert.ok(наВызов < 25, 'сервер ' + наВызов)
assert.ok(JSON.stringify(зал).length < 400000)
console.log(
  'PASS smooth remote motion at 150–624 ms packets with loss and jitter, send budget, nearest 12 of 47, hall of 48 with 52 overflow, ' +
    наВызов.toFixed(1) +
    ' ms per sync',
)
