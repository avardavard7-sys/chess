import assert from 'node:assert/strict'
import * as T from 'three'
import { создатУбранство, создатТропу, ЗАЛЫ_С_УБРАНСТВОМ } from './убранство.js'
import { оснастит, поза, применит } from './ведущий.js'

const залы = {
  Обучение: 'library',
  Онлайн: 'arena',
  Вдвоём: 'arena',
  Тренер: 'library',
  Друзья: 'library',
  Профиль: 'library',
  Клуб: 'arena',
  Магазин: 'shop',
  Анализ: 'arena',
  Рейтинг: 'arena',
  Партии: 'arena',
  Дуэли: 'arena',
  Библиотека: 'library',
  Школа: 'library',
  Турниры: 'arena',
  Задачи: 'library',
}
const столы = [
  [-5.72, 35.55, 1.195, 1.58],
  [5.72, 35.55, 1.195, 1.58],
  [-5.72, 40.67, 1.195, 1.58],
  [5.72, 40.67, 1.195, 1.58],
  [0, 30, 1.38, 0.715],
  [3.95, 30.72, 0.32, 0.32],
]
const занято = (блоки, u, d, зазор = 0.41) =>
  блоки.some(
    ([x, y, X, Y]) =>
      Math.hypot(Math.max(0, Math.abs(u - x) - X), Math.max(0, Math.abs(d - y) - Y)) < зазор,
  )
let всего = 0
for (const [имя, уклад] of Object.entries(залы)) {
  const у = создатУбранство(T, имя, уклад),
    п = у.геометрия.attributes.position
  assert.ok(п.count > 300 && п.count === у.геометрия.attributes.color.count, имя)
  assert.ok(у.треуголников < 12000, имя + ' ' + у.треуголников)
  всего += у.треуголников
  for (let и = 0; и < п.count; и++) {
    const x = п.getX(и),
      y = п.getY(и),
      z = п.getZ(и)
    assert.ok(Number.isFinite(x + y + z), имя)
    assert.ok(
      Math.abs(x) < (y < 32.4 ? 8.9 : 11.2) && y > 25.7 && y < 45.1,
      имя + ' край ' + x + ' ' + y,
    )
    assert.ok(z > -0.03 && z < 7.2, имя + ' высота ' + z)
  }
  const все = [...у.блоки, ...столы]
  const пути = [
    [0, 26],
    [0, 27.9],
    [2.3, 28.4],
    [-2.3, 28.4],
    [3.0, 29.6],
    [2.6, 31.9],
    [-2.6, 31.9],
    [3.9, 33.4],
    [-3.9, 33.4],
    [3.9, 35.55],
    [-3.9, 35.55],
    [3.9, 38.1],
    [-3.9, 38.1],
    [3.9, 40.67],
    [-3.9, 40.67],
    [3.9, 43],
    [-3.9, 43],
    [0, 43.6],
    [0, 33.2],
  ]
  for (const [u, d] of пути) assert.ok(!занято(все, u, d), имя + ' закрыт проход ' + u + ' ' + d)
  const сетка = new Set(),
    очеред = [[0, 26]],
    ключ = (u, d) => Math.round(u * 4) + ':' + Math.round(d * 4)
  сетка.add(ключ(0, 26))
  while (очеред.length) {
    const [u, d] = очеред.pop()
    for (const [а, б] of [
      [0.25, 0],
      [-0.25, 0],
      [0, 0.25],
      [0, -0.25],
    ]) {
      const нu = u + а,
        нd = d + б
      if (Math.abs(нu) > (нd < 32.4 ? 8.1 : 10.5) || нd < 25.8 || нd > 44.2) continue
      if (сетка.has(ключ(нu, нd)) || занято(все, нu, нd)) continue
      сетка.add(ключ(нu, нd))
      очеред.push([нu, нd])
    }
  }
  for (const [u, d] of пути) assert.ok(сетка.has(ключ(u, d)), имя + ' не дойти до ' + u + ' ' + d)
  if (ЗАЛЫ_С_УБРАНСТВОМ.includes(имя)) assert.ok(у.блоки.length > 2, имя)
}

const тропа = создатТропу(T, [0, 5, 11, 16])
assert.ok(тропа.треуголников > 500 && тропа.треуголников < 6000)
const виды = ['пройдена', 'начата', 'открыта', ...Array(18).fill('закрыта')]
assert.equal(тропа.обновит(виды, 1), true)
assert.equal(тропа.обновит(виды, 1), false)
assert.equal(тропа.обновит(виды, 2), true)
const части = тропа.группа.children.filter((о) => о.isInstancedMesh)
assert.deepEqual(
  части.map((о) => о.count),
  [21, 21, 1, 18, 18],
)
тропа.оживит(1234)

const тело = new T.Group()
const куб = (x, y, z, ш, г, в) => {
  const м = new T.Mesh(new T.BoxGeometry(ш, г, в))
  м.position.set(x, y, z)
  return м
}
for (const [x, выс, верх] of [
  [-1, 2.48, 3.33],
  [1, 2.48, 3.33],
  [-0.5, 1.07, 2.05],
  [0.5, 1.07, 2.05],
]) {
  const узел = new T.Group()
  узел.position.z = верх
  узел.rotation.x = 0.7
  узел.add(куб(x, 0, выс - верх, 1, 0.6, верх === 2.05 ? 2.1 : 1.95))
  тело.add(узел)
}
тело.add(
  куб(0, 0, 2.8, 1.3, 1, 1.8),
  куб(0, 0, 4.1, 1.2, 1, 1.1),
  куб(0, -0.5, 4.2, 0.3, 0.05, 0.2),
)
тело.position.set(40, -7, 8)
тело.rotation.z = 2
тело.scale.setScalar(0.367)
const снасть = оснастит(T, тело)
assert.equal(снасть.руки.length, 2)
assert.equal(снасть.ноги.length, 2)
assert.deepEqual(
  снасть.руки.map((р) => р.сторона),
  [-1, 1],
)
assert.ok(Math.abs(снасть.руки[0].узел.position.x + 0.74) < 0.02)
assert.ok(Math.abs(снасть.руки[1].узел.position.x - 0.74) < 0.02)
assert.equal(снасть.голова.children.length, 3)
assert.equal(тело.scale.x, 1)
const привет = поза(снасть, 'привет', 0.3, 1.2, true)
assert.ok(привет.левая[1] > 2 && привет.рот > 0.2)
for (let и = 0; и < 60; и++) применит(снасть, привет, 0.3)
assert.ok(снасть.руки[0].узел.rotation.y > 2)
assert.ok(снасть.рот.visible)
const покой = поза(снасть, '', 0, 3, false)
for (let и = 0; и < 80; и++) применит(снасть, покой, 0.3)
assert.ok(Math.abs(снасть.руки[0].узел.rotation.y) < 0.01 && !снасть.рот.visible)
for (const вид of ['да', 'нет', 'думает', 'радост', 'привет', ''])
  for (let ф = 0; ф <= 1; ф += 0.1) {
    const ц = поза(снасть, вид, ф, 5 + ф, ф > 0.5)
    assert.ok([...ц.левая, ...ц.правая, ц.кивок, ц.качание, ц.прыжок].every(Number.isFinite))
    assert.ok(ц.прыжок >= 0 && ц.прыжок < 0.4)
  }

console.log(
  'PASS  room décor for 16 rooms: ' +
    всего +
    ' triangles in total, every walkway and table reachable, task path states, figure rig and gestures',
)
