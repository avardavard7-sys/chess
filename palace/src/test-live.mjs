import assert from 'node:assert/strict'
import { identity, seal, unseal } from './voice-frames.js'
import { Battle } from './battle.js'
import { Sortie } from './sortie.js'

const [a, b, c] = await Promise.all([identity(), identity(), identity()])
const ab = await a.peer(b.pub),
  ba = await b.peer(a.pub),
  ac = await a.peer(c.pub),
  ca = await c.peer(a.pub)
const bytes = new Uint8Array(1920).fill(128)
const personal = await seal(bytes, 1, 'a', [['b', ab]], 'friend')
assert.deepEqual(await unseal(personal, ba, 'a', 'b'), bytes)
assert.equal(await unseal(personal, ca, 'a', 'c'), undefined)
const group = await seal(
  bytes,
  2,
  'a',
  [
    ['b', ab],
    ['c', ac],
  ],
  'all',
)
assert.deepEqual(await unseal(group, ba, 'a', 'b'), bytes)
assert.deepEqual(await unseal(group, ca, 'a', 'c'), bytes)
const room = { slots: [1, 2], names: ['Один', 'Два'] }
const battle = new Battle(room, 2),
  sim = new Sortie(true)
const pilot = battle.fleet[1]
pilot.yaw = Math.PI - 0.1
battle.render(sim, 0, 1 / 60, true)
pilot.yaw = -Math.PI + 0.1
battle.render(sim, 0.05, 1 / 60, true)
assert.ok(sim.yaw > Math.PI - 0.1 && sim.yaw < Math.PI + 0.1)
assert.equal(pilot.yaw, -Math.PI + 0.1)
assert.ok(Math.abs(sim.dir.length() - 1) < 1e-6)
console.log('PASS personal and group voice delivery, remote turn smoothing through 180 degrees')
