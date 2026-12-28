import { Battle, controls } from './battle.js'
import { FINISH } from './road.js'
const end = FINISH
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const clock = () => performance.now()
export function driver(slot, seconds, r) {
  const v = r ? 32 + slot * 1.45 : 19 + slot
  const t = Math.max(0, seconds),
    rise = Math.min(v / 8, t)
  return {
    r,
    d: 4 * rise * rise + v * (t - rise) - Math.floor(slot / 2) * 8,
    u: (slot % 2 ? -2.52 : 2.52) + Math.sin(t * 0.54 + slot) * 0.88,
    yaw: 0,
    v: rise * 8,
    lift: 0,
  }
}
export function contact(g, peers) {
  if (g.finish || g.impact > 0) return
  for (const { car: a } of peers) {
    if (!a || Math.abs(a.lift - g.lift) > 1.6 || Math.abs(g.d - a.d) > 5.3) continue
    const dx = g.u + g.center(g.d) - (a.u + g.center(a.d)),
      dz = g.d - a.d
    const yaw = g.yaw,
      l = dx * Math.sin(yaw) + dz * Math.cos(yaw),
      cross = dx * Math.cos(yaw) - dz * Math.sin(yaw)
    if (Math.abs(l) > (g.r ? 4.45 : 3.94) || Math.abs(cross) > (g.r ? 2.13 : 1.78)) continue
    const delta = Math.hypot(
      g.v * Math.sin(yaw) - a.v * Math.sin(a.yaw),
      g.v * Math.cos(yaw) - a.v * Math.cos(a.yaw),
    )
    const side = Math.sign(cross) || 1,
      back = Math.abs(l) > 2.55
    if (back) g.d += Math.sign(l) * Math.max(0.08, (g.r ? 4.48 : 3.96) - Math.abs(l)) * 0.58
    else g.u += side * ((g.r ? 2.18 : 1.82) - Math.abs(cross)) * 0.56
    if (delta > 2)
      g.hit(
        side,
        clamp(g.v * 0.43 + a.v * Math.cos(yaw - a.yaw) * 0.43, -8, 53),
        delta * (back ? 0.79 : 0.6),
        back ? (l < 0 ? 0 : 1) : side > 0 ? 2 : 3,
      )
    return
  }
}
export class Round {
  constructor(r, id, net, time, act) {
    this.r = r
    this.id = id
    this.net = net
    this.time = time
    this.act = act
    this.slot = r.slots.indexOf(id)
    this.seq = 0
    this.peers = new Map()
    this.cars = []
    this.sent = -1000
    this.started = clock()
    this.air = r.mode === 'air'
    this.rally = r.mode === 'race'
    this.input = {}
    this.finishTimes = new Map()
    if (this.air) this.battle = new Battle(r, id, (...a) => this.fx?.(...a))
  }
  receive(from, m) {
    const r = this.r
    if (
      !m ||
      m.round !== r.round ||
      r.left.includes(from) ||
      !r.players.includes(from) ||
      from === this.id ||
      !Number.isSafeInteger(m.seq)
    )
      return
    const last = this.peers.get(from)
    if (last && last.seq >= m.seq && clock() - last.at < 2200) return
    if (this.air) {
      if (from === r.host && m.world?.t <= Math.max(0, this.seconds) + 3) this.battle.load(m.world)
      this.peers.set(from, { input: controls(m.input), at: clock(), seq: m.seq })
    } else {
      const a = m.car
      if (
        !a ||
        ![a.u, a.d, a.v, a.yaw, a.lift].every(Number.isFinite) ||
        Math.abs(a.u) > 10000 ||
        Math.abs(a.d) > 1e6 ||
        Math.abs(a.v) > 65 ||
        Math.abs(a.yaw) > 1e4 ||
        Math.abs(a.lift) > 50
      )
        return
      if (
        this.rally &&
        (a.d > this.seconds * 63 + 15 ||
          Math.abs(a.u) > 16 ||
          !Number.isInteger(a.gate) ||
          a.gate < 1 ||
          a.gate > 20 ||
          a.d > a.gate * 600 + 5)
      )
        return
      if (
        this.rally &&
        a.done &&
        a.gate === 20 &&
        a.d >= end &&
        this.seconds > 190 &&
        !this.finishTimes.has(from)
      )
        this.finishTimes.set(from, this.seconds + clamp(+a.penalty || 0, 0, 300))
      this.peers.set(from, { car: { ...a, r: this.rally }, at: clock(), seq: m.seq })
    }
  }
  get seconds() {
    return (this.time() - this.r.start) / 1000
  }
  get leader() {
    return this.r.host === this.id
  }
  send(data, ms = 105) {
    if (clock() - this.sent < ms) return false
    const ok = this.net.transmit({ round: this.r.round, seq: ++this.seq, ...data })
    if (ok) this.sent = clock()
    return ok
  }
  finish(win) {
    if (!this.leader || this.pending || this.retry > clock()) return
    this.pending = true
    this.act('result', { win, round: this.r.round }).finally(() => {
      this.pending = false
      this.retry = clock() + 1800
    })
  }
  bind(root, stop) {
    this.stop = stop
    const label = document.createElement('div')
    label.className = 'matchTag'
    root.append(label)
    this.label = label
    const exit = document.createElement('button')
    exit.textContent = 'Выйти'
    exit.className = 'matchExit'
    exit.onclick = () => {
      if (exit.textContent === 'Выйти') {
        exit.textContent = 'Точно выйти?'
        setTimeout(() => (exit.textContent = 'Выйти'), 2600)
      } else this.act('exit')
    }
    root.append(exit)
  }
  note(t) {
    if (!this.label) return
    const text = this.seconds < 0 ? 'Старт через ' + Math.ceil(-this.seconds) : t
    if (this.label.textContent !== text) this.label.textContent = text
    this.label.hidden = !text
  }
  fly(s, dt, input, fx) {
    this.fx = fx
    const b = this.battle,
      t = this.seconds
    this.input = {
      ...input,
      fire: this.input.fire || input.fire,
      flare: this.input.flare || input.flare,
    }
    const host = this.peers.get(this.r.host)
    if (this.leader && t > 0) {
      const map = new Map([[this.id, input]])
      for (let [i, data] of this.peers) if (clock() - data.at < 560) map.set(i, data.input)
      let remaining = Math.min(0.24, Math.max(0, t - b.time))
      while (remaining > 0) {
        const d = Math.min(1 / 60, remaining)
        b.step(d, map, this.r.left)
        remaining -= d
      }
      if (b.outcome !== undefined) this.finish(b.outcome)
    }
    const cadence = this.leader ? 104 : 115
    if (
      clock() - this.sent >= cadence &&
      this.send({ input: this.input, world: this.leader ? b.pack() : undefined }, cadence)
    )
      this.input = {}
    const lag = this.leader ? 0 : Math.min(0.16, host ? (clock() - host.at) * 0.001 : 0)
    b.render(s, lag, dt, !this.leader)
    this.note(
      !this.leader && t > 0 && (!host || clock() - host.at > 2400)
        ? 'Ждём связь с ведущим'
        : b.outcome !== undefined
          ? 'Сохраняем итог…'
          : '',
    )
  }
  setup(g) {
    g.cars = []
    g.wet = this.rally
    g.d = -8 * Math.floor(this.slot / 2)
    g.u = this.slot % 2 ? -2.35 : 2.35
    g.assist = g.u
    g.heading = g.angle(g.d)
  }
  drive(g, dt, keys) {
    const t = this.seconds,
      r = this.r
    if (t > 0 && !g.finish) {
      const n = Math.max(1, Math.ceil(dt * 100))
      for (let i = 0; i < n; i++) {
        g.step(dt / n, keys)
        contact(g, this.cars)
      }
    }
    const car = {
      d: g.d,
      u: g.u,
      yaw: g.yaw,
      v: g.v,
      lift: g.lift,
      r: g.r,
      done: !!g.finish,
      gate: g.next / 600,
      penalty: g.penalty,
    }
    this.send({ car }, g.finish ? 250 : 96)
    if (g.finish && !this.finishTimes.has(this.id)) this.finishTimes.set(this.id, t + g.penalty)
    this.cars = []
    r.slots.forEach((id, i) => {
      if (id === this.id || r.left.includes(id)) return
      let a
      if (id < 0) {
        a = driver(i, t, g.r)
        a.yaw = g.angle(a.d)
        if (this.rally && a.d >= end && !this.finishTimes.has(id)) this.finishTimes.set(id, t)
      } else {
        const peer = this.peers.get(id)
        if (!peer || clock() - peer.at > 2600) return
        a = { ...peer.car }
        a.d += Math.cos(a.yaw) * a.v * clamp((clock() - peer.at) / 1000, 0, 0.14)
      }
      this.cars.push({ id, car: a, name: r.names[i] })
    })
    g.place = 1 + this.cars.filter((v) => v.car.d > g.d).length
    const first = [...this.finishTimes]
      .filter(([id]) => !r.left.includes(id))
      .sort((a, b) => a[1] - b[1] || a[0] - b[0])[0]
    if (this.rally && first && t >= first[1] + 0.5) this.finish(first[0])
    this.note(
      g.finish
        ? 'Финиш · ждём итог с учётом штрафов'
        : !this.rally
          ? 'В пути · ' + (this.cars.length + 1)
          : '',
    )
  }
}
