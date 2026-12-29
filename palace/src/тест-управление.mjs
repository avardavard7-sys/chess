import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { движение, джойстик, автокамера, угол } from './управление.js'
import { координатыЗала, границы, расставить, переход, конец, ширина, пределЗала, экспонаты, план } from './пространство.js'
import { местаВитрины, ближнееМесто } from './лавка.js'
import { packet } from './link.js'
import { крайАтриума, крайПола } from './галерея.js'

const близко = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' / ' + b)
for (const r of [35, 40, 49]) {
  assert.deepEqual(джойстик(2, 2, r), [0, 0])
  близко(джойстик(r * 2, 1, r)[0], 1)
  близко(джойстик(r * 2, 1, r)[1], 0)
  близко(джойстик(0, -r, r)[1], -1)
  близко(Math.hypot(...джойстик(r, r, r)), 1)
}
for (let i = 0; i < 72; i++) {
  const a = i * Math.PI / 36
  for (let h = -1; h <= 1; h++) for (let v = -1; v <= 1; v++) {
    const [x, y] = движение(h, v, a)
    const длина = Math.max(1, Math.hypot(h, v))
    близко(x * Math.cos(a) - y * Math.sin(a), h / длина)
    близко(x * Math.sin(a) + y * Math.cos(a), v / длина)
    if (h || v <= 0) близко(автокамера(a, h, v, 0, 24, a + 0.15, 0.1), a)
  }
}
for (const fps of [12, 30, 60, 120]) {
  let a = Math.PI - 0.05
  for (let k = 0; k < fps; k++) a = автокамера(a, 0, 1, 0, 26, -Math.PI + 0.05, 1 / fps)
  близко(угол(-Math.PI + 0.05 - a), 0.1 * Math.exp(-3))
}
const было = 17.1 * (32.58 - 25.62) + 21.96 * (44.7 - 32.58)
const стало = 2 * (ширина(26) * (переход - 25.62) + ширина(переход) * (конец - переход))
близко(стало, было * 3)
const art = JSON.parse(gunzipSync(readFileSync(new URL('../assets/atelier.bin', import.meta.url))))
for (const тип of ['floor', 'shell', 'shop', 'library', 'games', 'arena', 'academy']) {
  const p = art.geo[тип][0]
  расставить(тип, p)
  for (let j = 0; j < p.length; j += 3)
    assert.ok(Math.abs(p[j]) < p[j + 1] * Math.tan(Math.PI / 8), тип + ' выходит в соседнюю комнату')
}
for (let i = 0; i < 24; i++) {
  const a = (i + 0.25) * Math.PI / 4, c = Math.cos(a), s = Math.sin(a)
  for (const u of [-14.5, 14.5]) {
    const d = конец - 0.45
    const x = u * c - d * s, y = d * c + u * s
    assert.ok(packet({ x, y, z: Math.floor(i / 8) * 8, face: 0, avatar: 1 }))
    const сеть = координатыЗала({ x, y })
    assert.ok(Math.hypot(сеть.x, сеть.y) < 49)
    const назад = координатыЗала(сеть, true)
    близко(назад.x, x)
    близко(назад.y, y)
    близко(x * c + y * s, u)
    близко(y * c - x * s, d)
  }
}
assert.equal(packet({x: пределЗала, y: 1, z: 0, face: 0, avatar: 1}), null)
const места = экспонаты(местаВитрины())
const помехи = ['grove','veranda','shop','island'].flatMap(k => границы(k, art.blocks[k]))
for (const [i, м] of места.entries()) м.товар = {id:i}
for (const м of места) {
  const x = м.u + 2.2 * Math.sin(м.поворот), y = м.d - 2.2 * Math.cos(м.поворот)
  assert.ok(Math.abs(x) < ширина(y) - 0.41 && y < конец - 0.41)
  assert.equal(ближнееМесто(места, x, y), м)
  assert.ok(!помехи.some(([u,d,w,h]) => Math.abs(u-x)<w+0.41 && Math.abs(d-y)<h+0.41), 'нет подхода к призу '+м.товар.id)
}
for (const [имя, u, d] of art.merch.slice(1)) {
  const [x,y] = план('shop',u,d)
  assert.ok(помехи.some(([a,b])=>a===x && b===y),имя)
}
console.log('PASS movement at 72 camera angles, 24 rooms, triple area, 20 reachable prizes and network bounds')
for (const s of [-1, 1]) {
  близко(крайАтриума(s, 0), 15.92)
  близко(крайАтриума(0, s), 15.32)
  for (const t of [-1, 1]) {
    for (const [x, y] of [[15.2, 11.58], [11.95, 14.96]]) {
      близко(крайАтриума(s * x, t * y), 19)
    }
  }
}
for (let i = 0; i < 360; i++) {
  const x = Math.cos(i * Math.PI / 180), y = Math.sin(i * Math.PI / 180)
  const r = крайАтриума(x, y)
  assert.ok(r >= 15.31 && r <= 19)
  близко(Math.hypot(...крайПола(x * 19, y * 19)), r)
  близко(Math.hypot(...крайПола(x * 19.12, y * 19.12)), r + 0.12)
  assert.deepEqual(крайПола(x * 25, y * 25), [x * 25, y * 25])
}
console.log('PASS upper galleries, railings and stair openings')
