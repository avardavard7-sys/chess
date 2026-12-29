import './тест-управление.mjs'
import assert from 'node:assert/strict'
import { step } from './server.js'
import { packet } from './link.js'
let room = {},
  time = 100000
function call(i, op, extra = {}, blocks = []) {
  const result = step(
    { room: structuredClone(room), name: 'User' + i, elo: 1100, blocks },
    'uid' + i,
    { op, ...extra },
    (time += 450),
  )
  if (result.update) room = result.nextroom
  return result.view
}
let a = call(1, 'join').me,
  b = call(2, 'join').me,
  c = call(3, 'join').me
assert.equal(call(1, 'sync').users.length, 3)
assert.equal(call(1, 'join', { name: 'fake' }).me, a)
assert.equal(call(1, 'name', { name: 'fake', status: 'привет' }).users[0].name, 'User1')
call(1, 'chat', { to: b, text: 'hidden' })
assert.equal(call(2, 'sync').chat[0].text, 'hidden')
assert.equal(call(3, 'sync').chat.length, 0)
call(1, 'friend', { to: b })
call(2, 'friend', { to: a })
assert.deepEqual(call(1, 'sync').friends, [b])
let inv = call(1, 'invite', { to: b, tc: '5+3', public: false }).invites[0].id
assert.throws(() => call(3, 'accept', { inv, to: a }))
const table = call(2, 'accept', { inv, to: a }).games[0].id
assert.equal(call(3, 'sync').games.length, 0)
const move = (i, ply, m) => call(i, 'move', { table, ply, move: m })
assert.throws(() => move(3, 0, 'e2e4'))
assert.throws(() => move(2, 0, 'e2e4'))
assert.throws(() => move(1, 0, 'e2e5'))
move(1, 0, 'f2f3')
assert.throws(() => move(1, 0, 'f2f3'))
move(2, 1, 'e7e5')
move(1, 2, 'g2g4')
assert.match(move(2, 3, 'd8h4').games[0].end, /Мат/)
inv = call(1, 'invite', { to: b, tc: '1+0', public: true }).invites[0].id
call(2, 'accept', { inv, to: a })
assert.equal(call(3, 'sync').games.length, 1)
time += 62000
assert.match(call(3, 'sync').games[0].end, /Время/)
call(1, 'block', { to: b })
assert.throws(() => call(2, 'chat', { to: a, text: 'no' }))
assert.equal(call(1, 'sync', {}, ['uid3']).users.length, 1)
time += 3700000
assert.equal(call(3, 'join').users.length, 1)
const pos = {
  x: 0,
  y: 3,
  z: 8,
  face: 0,
  avatar: 4,
  car: { u: 2, d: 14, yaw: 0, lift: 0, v: 43, r: true },
  air: { x: 5, y: 90, z: 5, yaw: 0, pitch: 0, bank: 0, speed: 35 },
}
assert.equal(packet(pos).car.d, 14)
assert.equal(packet(pos).air.speed, 35)
assert.equal(packet({ ...pos, avatar: 8 }), null)
assert.equal(packet({ ...pos, x: Infinity }), null)
console.log(
  'PASS 3 players, profile, private chat, friends, challenge, observer, permissions, legal moves, checkmate, clocks, blocks, expiration, motion packets',
)
time += 3700000
const restored = call(2, 'sync').me
assert.equal(room.users.find((p) => p.uid === 'uid2').id, restored)
assert.equal(call(2, 'sync').me, restored)
console.log('PASS reconnect after idle timeout')
