import { Sortie, clear } from './sortie.js'
import { V, surface, obstacle } from './range.js'
const clamp = (x) => Math.max(-1, Math.min(1, x || 0)),
  wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
export const controls = (a) => ({
  x: clamp(Number(a?.x)),
  y: clamp(Number(a?.y)),
  fire: !!a?.fire,
  boost: !!a?.boost,
  brake: !!a?.brake,
  flare: !!a?.flare,
})
const fields = [
  'yaw',
  'pitch',
  'bank',
  'speed',
  'hp',
  'cd',
  'ecm',
  'flare',
  'load',
  'kills',
  'rollRate',
  'pitchRate',
  'alpha',
  'flash',
  'distance',
]
const valid = (a, n) =>
  Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v) && Math.abs(v) < 1e8)
export class Battle {
  constructor(room, me, event = () => {}) {
    this.me = me
    this.event = event
    this.time = 0
    this.ammo = []
    this.room = room
    this.fleet = room.slots.map((id, i) => {
      const a = new Sortie(true),
        theta = (i * 2 * Math.PI) / room.slots.length
      a.p.set(Math.sin(theta) * 1330, 3950 + 42 * i, Math.cos(theta) * 1330)
      a.yaw = theta
      a.dir.set(-Math.sin(theta), 0, -Math.cos(theta))
      return Object.assign(a, {
        id,
        nick: room.names[i],
        track: 0,
        nextShot: 4 + i * 0.4,
        lockID: 0,
      })
    })
  }
  ai(a) {
    const b = this.fleet
      .filter((v) => v !== a && v.hp > 0)
      .sort((x, y) => x.p.distanceToSquared(a.p) - y.p.distanceToSquared(a.p))[0]
    if (!b) return {}
    const d = a.p.distanceTo(b.p),
      delta = b.p
        .clone()
        .addScaledVector(b.dir, Math.min(2, d / 730) * b.speed)
        .sub(a.p)
    let heading = Math.atan2(-delta.x, -delta.z),
      pitch = Math.atan2(delta.y, Math.hypot(delta.x, delta.z))
    if (d < 290) {
      heading = a.yaw + 1
      pitch = 0.31
    }
    if (a.p.y < surface(a.p.x, a.p.z) + 480 || a.p.y < 850) pitch = 0.58
    if (a.p.length() > 6500) heading = Math.atan2(a.p.x, a.p.z)
    const lock = this.ammo.some((m) => m.target === a.id && m.p.distanceTo(a.p) < 650)
    return {
      x: clamp(wrap(a.yaw - heading) * 2 - a.bank * 0.13),
      y: clamp(pitch * 1.8),
      fire: d > 385 && this.time > a.nextShot,
      boost: d > 3200,
      brake: d < 700,
      flare: lock && a.hp <= 2,
    }
  }
  step(dt, inputs, left = []) {
    if (this.outcome !== undefined) return
    this.time += dt
    for (const a of this.fleet) {
      if (left.includes(a.id)) a.hp = 0
      if (a.hp <= 0) continue
      const input = a.id < 0 ? this.ai(a) : controls(inputs.get(a.id))
      a.bots = []
      a.rockets = []
      a.lock = null
      a.step(dt, { ...input, fire: false })
      if (a.result) {
        a.hp = 0
        this.event('burst', a.p)
        continue
      }
      let target = null,
        best = -1
      for (const b of this.fleet) {
        if (b.hp <= 0 || a === b) continue
        const rel = b.p.clone().sub(a.p),
          d = rel.length()
        if (d < 16) {
          a.hp = b.hp = 0
          this.event('burst', a.p)
          break
        }
        const dot = rel.normalize().dot(a.dir),
          score = dot - d * 0.000045
        if (d < 3100 && dot > 0.935 && score > best && clear(a.p, b.p)) {
          best = score
          target = b
        }
      }
      if (!a.hp) continue
      a.lockID = target?.id || 0
      if (input.fire && !a.cd && (target || a.id > 0)) {
        this.ammo.push({
          from: a.id,
          target: a.lockID,
          p: a.p.clone().addScaledVector(a.dir, 11),
          d: a.dir.clone(),
          age: 0,
        })
        a.cd = 1.45
        a.nextShot = this.time + 3.3
        if (a.id === this.me || a.lockID === this.me)
          this.event(a.id === this.me ? 'launch' : 'incoming', a.p)
      }
    }
    this.ammo = this.ammo.filter((m) => {
      const b = this.fleet.find((a) => a.id === m.target && a.hp > 0)
      m.age += dt
      if (b && b.flare > 0) m.target = 0
      if (b && m.target) {
        const lead = b.p.clone().sub(m.p)
        lead.addScaledVector(b.dir, Math.min(0.9, lead.length() / 780) * b.speed).normalize()
        const angle = m.d.angleTo(lead)
        if (angle > 2.05) m.target = 0
        else
          m.d.applyAxisAngle(
            new V().crossVectors(m.d, lead).normalize(),
            Math.min(angle, 2.25 * dt),
          )
      }
      const prev = m.p.clone()
      m.p.addScaledVector(m.d, Math.min(810, 530 + 300 * m.age) * dt)
      this.event('trail', prev, m.p)
      if (m.age > 7 || m.p.y < Math.max(4, surface(m.p.x, m.p.z) + 3) || obstacle(m.p)) return false
      const victim = this.fleet.find(
        (v) =>
          v.hp > 0 &&
          v.id !== m.from &&
          v.p.distanceTo(m.p) < (m.target === v.id ? 30 : 15) &&
          !(v.flare > 0 && !m.target),
      )
      if (!victim) return true
      victim.hp--
      victim.flash = 1
      if (!victim.hp) this.fleet.find((a) => a.id === m.from).kills++
      this.event('burst', m.p)
      return false
    })
    const alive = this.fleet.filter((a) => a.hp > 0)
    if (alive.length <= 1) this.outcome = alive[0]?.id || 0
    else if (this.time >= 300) {
      alive.sort((a, b) => b.hp - a.hp || b.kills - a.kills)
      this.outcome =
        alive[0].hp === alive[1].hp && alive[0].kills === alive[1].kills ? 0 : alive[0].id
    }
  }
  pack() {
    return {
      t: this.time,
      a: this.fleet.map((v) => [...v.p.toArray(), ...fields.map((k) => v[k]), v.lockID]),
      m: this.ammo.map((v) => [v.from, v.target, v.age, ...v.p.toArray(), ...v.d.toArray()]),
    }
  }
  load(d) {
    if (
      !Number.isFinite(d?.t) ||
      d.t < this.time ||
      !Array.isArray(d.a) ||
      d.a.length !== this.fleet.length ||
      !d.a.every((a) => valid(a, fields.length + 4)) ||
      !Array.isArray(d.m) ||
      d.m.length > 32 ||
      !d.m.every((a) => valid(a, 9))
    )
      return
    this.time = d.t
    this.fleet.forEach((v, i) => {
      const a = d.a[i]
      if (v.hp > a[7]) this.event('burst', v.p)
      v.p.fromArray(a)
      fields.forEach((k, j) => (v[k] = a[3 + j]))
      v.lockID = a.at(-1)
      v.time = d.t
      v.dir.set(
        -Math.sin(v.yaw) * Math.cos(v.pitch),
        Math.sin(v.pitch),
        -Math.cos(v.yaw) * Math.cos(v.pitch),
      )
    })
    this.ammo = d.m.map((v) => ({
      from: v[0],
      target: v[1],
      age: v[2],
      p: new V().fromArray(v, 3),
      d: new V().fromArray(v, 6),
    }))
  }
  render(s, lag, dt, remote = false) {
    const a = this.fleet.find((v) => v.id === this.me)
    const f = s.squad ? 1 - Math.exp(-dt * 20) : 1
    s.squad = true
    s.time = this.time + lag
    s.free = false
    const copy = (obj, v) => {
      obj.p.lerp(v.p.clone().addScaledVector(v.dir, lag * v.speed), f)
      // Packets arrive at ~9 Hz. Smooth attitude on the client, never feedback into hits.
      for (const k of fields) {
        if (remote && obj.id === v.id && (k === 'yaw' || k === 'pitch' || k === 'bank'))
          obj[k] += wrap(v[k] - obj[k]) * f
        else obj[k] = v[k]
      }
      obj.dir.set(
        -Math.sin(obj.yaw) * Math.cos(obj.pitch),
        Math.sin(obj.pitch),
        -Math.cos(obj.yaw) * Math.cos(obj.pitch),
      )
      obj.id = v.id
      obj.nick = v.nick
      return obj
    }
    copy(s, a)
    s.bots = this.fleet
      .filter((v) => v.hp > 0 && v !== a)
      .map((v) => copy(s.bots.find((o) => o.id === v.id) || { p: v.p.clone(), dir: new V() }, v))
    s.lock = s.bots.find((v) => v.id === a.lockID)
    s.rockets = this.ammo.map((m) => ({
      ...m,
      enemy: m.from !== this.me,
      aim: m.target === this.me ? s : null,
    }))
    s.warning = !a.hp
      ? 'Самолёт сбит · ждём итог боя'
      : s.rockets.some((r) => r.aim)
        ? 'Ракета! Выпусти ловушки'
        : a.warning || ''
  }
}
