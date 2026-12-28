import assert from 'node:assert/strict'
import { step } from './server.js'
import { Round, contact } from './round.js'
import { Battle } from './battle.js'
import { Drive } from './road.js'
import { Sortie } from './sortie.js'
let t = Date.now(),
  room = {}
function call(i, op = 'sync', a = {}) {
  let { view, nextroom, update } = step(
    { room: structuredClone(room), name: 'U' + i, elo: 1000 },
    'u' + i,
    { op, ...a },
    (t += 220),
  )
  if (update) room = structuredClone(nextroom)
  return view
}
function populate(n) {
  room = {}
  for (let i = 1; i <= n; i++) assert.equal(call(i, 'join').me, i)
}
function act(i, act, mode, code, opt = {}) {
  return call(i, 'arena', { act, mode, code, ...opt }).arena
}
for (const mode of ['air', 'race', 'drive']) {
  populate(20)
  for (let i = 1; i <= 20; i++) act(i, 'open', mode)
  assert.equal(room.rooms.length, 4)
  assert.equal(new Set(room.rooms.map((r) => r.code)).size, 4)
  for (let i = 1; i <= 20; i++) {
    const r = call(i).arena
    assert.equal(r.phase, 'run')
    assert.deepEqual(
      r.slots,
      [1, 2, 3, 4, 5].map((v) => v + Math.floor((i - 1) / 5) * 5),
    )
  }
  populate(4)
  for (let i = 1; i <= 4; i++) act(i, 'open', mode)
  t += 15100
  assert.deepEqual(call(1).arena.slots, [1, 2, 3, 4, -101])
  populate(6)
  const { code } = act(1, 'private', mode)
  const cmd = (i, k, args) => act(i, k, mode, code, args)
  assert.throws(() => cmd(1, 'start'))
  cmd(1, 'invite', { to: 2 })
  assert.equal(call(2).arcadeInvites[0].code, code)
  assert.equal(call(3).arcadeInvites.length, 0)
  assert.throws(() => act(2, 'join', mode, 'wrong'))
  cmd(2, 'join')
  assert.throws(() => cmd(2, 'start'))
  let r = cmd(1, 'start'),
    round = r.round
  assert.deepEqual(r.slots, [1, 2])
  assert.throws(() => cmd(3, 'join'))
  assert.throws(() => cmd(1, 'result', { round, win: 1 }))
  t += 8100
  assert.throws(() => cmd(2, 'result', { round, win: 2 }))
  if (mode !== 'drive') {
    if (mode === 'race') {
      assert.throws(() => cmd(1, 'result', { round, win: 2 }))
      for (let j = 0; j < 11; j++) {
        t += 20000
        call(1)
        call(2)
      }
    }
    assert.throws(() => cmd(1, 'result', { round, win: 4 }))
    assert.equal(cmd(1, 'result', { round, win: 2 }).winner, 2)
    assert.equal(call(2).arena.winner, 2)
    assert.equal(cmd(2, 'again', { round }).phase, 'over')
    assert.notEqual(cmd(1, 'again', { round }).round, round)
    t += 8300
    assert.throws(() => cmd(1, 'result', { round, win: 1 }))
    cmd(1, 'exit')
    assert.equal(call(2).arena.winner, 2)
  } else {
    assert.throws(() => cmd(1, 'result', { round, win: 1 }))
    cmd(1, 'exit')
    assert.equal(call(2).arena.phase, 'run')
  }
  populate(6)
  let c = act(1, 'private', mode).code
  for (let i = 2; i <= 5; i++) act(i, 'join', mode, c)
  assert.throws(() => act(6, 'join', mode, c))
  act(1, 'start', mode, c)
  act(1, 'exit', mode, c)
  assert.equal(call(2).arena.host, 2)
  for (let j = 0; j < 3; j++) {
    t += 14000
    call(2)
    call(3)
    call(4)
  }
  assert(call(2).arena.left.includes(5))
  console.log(
    'PASS',
    mode,
    '20/4/2, invitations, room boundaries, authority, exit, host migration, timeout',
  )
}
for (let n = 2; n <= 5; n++) {
  const demo = { slots: Array.from({ length: n }, (_, i) => i + 1), names: ['A', 'B', 'C', 'D', 'E'] }
  const b = new Battle(demo, 1),
    peer = new Battle(demo, 2)
  for (let i = 0; i < 450; i++) {
    b.step(1 / 60, new Map([[1, { fire: true }]]))
    if (i === 30) assert(b.fleet.every((p) => p.hp === 3))
  }
  peer.load(JSON.parse(JSON.stringify(b.pack())))
  assert.equal(JSON.stringify(peer.pack()), JSON.stringify(b.pack()))
  let s = new Sortie(true)
  peer.render(s, 0.04, 1 / 60)
  assert(s.squad)
  if (n === 2) assert.equal(b.outcome, 1)
}
const demo = {
  slots: [1, 2],
  players: [1, 2],
  names: ['A', 'B'],
  left: [],
  host: 1,
  round: 49,
  mode: 'race',
  start: 0,
}
let win,
  now = 0,
  match = new Round(
    demo,
    1,
    { transmit: () => true },
    () => now,
    async (k, v) => {
      win = v.win
    },
  )
const g = new Drive(true)
match.setup(g)
for (let i = 0; i < 500; i++) {
  now += 20
  match.drive(g, 0.02, { up: true })
}
assert(g.d > 100)
const a = { v: 0, d: g.d + 1, u: g.u, lift: g.lift, yaw: g.yaw }
contact(g, [{ car: a }])
assert(g.hits > 0)
const done = {
  car: { v: 43, d: 12000, u: 2, lift: 0, yaw: 0, gate: 20, penalty: 1, done: true },
  round: 49,
  seq: 1,
}
match.receive(2, done)
assert(!match.finishTimes.size)
now = 305000
match.receive(6, done)
assert(!match.finishTimes.size)
match.receive(2, done)
now += 2000
match.drive(g, 0.016, {})
assert.equal(win, 2)
console.log('PASS flight spawn, weapons, sync, collision, race gates, remote finish')
