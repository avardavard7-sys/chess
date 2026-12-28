import {
  V,
  PI,
  min,
  max,
  mix,
  sat,
  hypot,
  sin,
  cos,
  abs,
  exp,
  surface,
  obstacle,
  bridges,
  channel,
} from './range.js'
const clamp = (n) => max(-1, min(1, n)),
  direction = (yaw, pitch) => new V(-sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch))
const angle = (v) => Math.atan2(-v.x, -v.z),
  wrap = (a) => Math.atan2(sin(a), cos(a))
const wall = (p) => max(abs(p.x), abs(p.z))
const impact = (p) => p.y < 4 || obstacle(p) || p.y < surface(p.x, p.z) + 4
export const levels = [
  {
    title: 'Первый вылет',
    place: 'Северный фьорд',
    z: 0,
    y: 355,
    yaw: 0.49,
    squads: [2, 2],
    speed: 156,
    think: 0.55,
    turn: 0.43,
    interval: 10,
    aim: 0.95,
    info: 'Две пары дронов. Освой захват и пуск над водой.',
  },
  {
    title: 'Перехват',
    place: 'Западный пролив',
    z: -7750,
    y: 580,
    yaw: 0.1,
    squads: [3, 3],
    speed: 196,
    think: 0.33,
    turn: 0.56,
    interval: 6.5,
    aim: 0.68,
    info: 'Ведомые заходят с флангов. Следи за предупреждениями.',
  },
  {
    title: 'Высший пилотаж',
    place: 'Ледяной хребет',
    z: 12600,
    y: 720,
    yaw: 0,
    squads: [3, 3, 3],
    speed: 227,
    think: 0.21,
    turn: 0.66,
    interval: 4.3,
    aim: 0.48,
    info: 'Три группы. Ведущие применяют ловушки. Держись на хвосте и повторяй пуск.',
  },
]
export function clear(a, b) {
  let v = b.clone().sub(a),
    n = Math.ceil(v.length() / 47)
  for (let bridge of bridges) {
    let k = (bridge.z - a.z) / v.z
    if (k > 0 && k < 1 && obstacle(a.clone().addScaledVector(v, k))) return false
  }
  for (let j = 1; j < n; j++) {
    let q = a.clone().addScaledVector(v, j / n)
    if (q.y < surface(q.x, q.z) + 5 || obstacle(q)) return false
  }
  return true
}
const probe = (p, dir, dist) => p.clone().addScaledVector(dir, dist)
const right = (yaw) => new V(cos(yaw), 0, -sin(yaw))
function avoid(bot, yaw, targetY) {
  const { p, speed } = bot
  let best = Infinity,
    choice
  for (let offset of [0, 0.63, -0.63, 1.32, -1.32, 2.35, -2.35]) {
    const heading = yaw + offset
    let need = targetY,
      risk = 0
    for (let i = 1; i <= 9; i++) {
      let distance = i * speed * 0.63,
        f = direction(bot.yaw + clamp(wrap(heading - bot.yaw)) * min(1, i * 0.155), 0)
      let point = probe(p, f, distance)
      let h = max(95, surface(point.x, point.z) + 143)
      if (bridges.some((b) => abs(b.z - point.z) < 99 && abs(b.x - point.x) < 5100)) h = max(h, 567)
      if (wall(point) > 29450) risk += 4000
      risk += max(0, h - p.y - distance * 0.52) * (11 - i)
      need = max(need, h)
    }
    let cost = risk + max(0, need - p.y) * 0.44 + abs(offset) * 169
    if (cost < best) {
      best = cost
      choice = { heading, need }
    }
    if (!cost) break
  }
  return choice
}
function plan(bot, s) {
  const { p, i } = bot,
    level = s.level
  const dist = p.distanceTo(s.p),
    threat = s.rockets.find((r) => r.aim === bot && r.age > level.think && r.p.distanceTo(p) < 1420)
  let goal, mode
  if (dist < 6500 && clear(p, s.p)) {
    bot.track = s.p.clone()
    bot.velocity = s.dir.clone().multiplyScalar(s.speed)
    bot.seen = s.time
  }
  const age = s.time - bot.seen,
    projected = probe(bot.track, bot.velocity, min(age, 2.1))
  if (wall(p) > 27800) {
    goal = new V(0, 1650, 0)
    mode = 'return'
  } else if (threat) {
    let cross = new V(-threat.d.z, 0, threat.d.x).normalize()
    goal = probe(p, cross, (i % 2 ? 1 : -1) * 1400)
    goal.y += 450
    mode = 'evade'
    if (s.rank === 2 && i === 0 && !bot.spent && dist > 620) {
      bot.spent = true
      threat.aim = null
      threat.d.y -= 0.4
      threat.d.normalize()
      s.event('decoy', p)
      s.note = 'Ведущий сбросил ловушки'
      s.noteUntil = s.time + 1.7
    }
  } else if (bot.age < 3.6 && s.wave === 1 && s.rank === 0) {
    goal = probe(p, bot.dir, 800)
    mode = 'patrol'
  } else if (dist < 420 || bot.breakUntil > s.time) {
    if (bot.breakUntil <= s.time) {
      bot.breakUntil = s.time + 1.85
      bot.breakDir = direction(bot.yaw + (i % 2 ? -0.9 : 0.9), 0.19)
    }
    goal = probe(p, bot.breakDir, 1300)
    mode = 'extend'
  } else if (age > 2.4) {
    goal = projected.addScaledVector(right(bot.yaw), i === 1 ? -620 : 620)
    goal.y += 430
    mode = 'search'
  } else {
    goal = probe(projected, bot.velocity, min(2.8, dist / 580))
    if (i !== 0 && s.rank && dist > 1330) {
      goal.addScaledVector(right(angle(bot.velocity)), i === 1 ? -1070 : 1070)
      goal.addScaledVector(bot.velocity, -3.7)
      goal.y += i === 1 ? 320 : 130
      mode = 'flank'
    } else mode = 'intercept'
  }
  for (let b of s.bots)
    if (b !== bot) {
      let away = p.clone().sub(b.p)
      if (away.length() < 255) goal.addScaledVector(away.normalize(), 1050)
    }
  let { heading, need } = avoid(bot, angle(goal.clone().sub(p)), min(5300, max(155, goal.y)))
  bot.goalYaw = heading
  bot.goalY = need
  bot.mode = mode
  bot.think = s.time + level.think * (1 + i * 0.06)
}
function flyBot(b, s, dt) {
  if (!b.age || b.think <= s.time) plan(b, s)
  b.age += dt
  let turn = clamp(wrap(b.goalYaw - b.yaw) * 1.73)
  b.bank = mix(b.bank, turn * 1.22, 1 - exp(-4.15 * dt))
  b.yaw += ((s.level.turn * b.bank) / 1.22) * dt
  let climb = clamp((b.goalY - b.p.y) / 360)
  b.pitch = mix(b.pitch, climb * (climb > 0 ? 0.96 : 0.6), 1 - exp(-3.2 * dt))
  let proximity = s.p.distanceTo(b.p)
  let closure =
    proximity < 1080 && b.mode === 'intercept' ? min(35, max(0, (1080 - proximity) * 0.054)) : 0
  let base = s.level.speed - closure + (b.mode === 'evade' || b.mode === 'extend' ? 55 : 0)
  b.speed = mix(b.speed, base - 21 * abs(turn) - 18 * sin(b.pitch), 1 - exp(-0.8 * dt))
  b.dir = direction(b.yaw, b.pitch)
  b.p.addScaledVector(b.dir, b.speed * dt)
}
export class Sortie {
  constructor(free = false, event = () => {}, rank = 0, slot = 0) {
    this.rollRate = this.pitchRate = this.alpha = this.buffet = this.turbulence = 0
    this.event = event
    this.rank = free ? 0 : rank
    const level = (this.level = levels[this.rank])
    const { yaw, y, z } = level
    Object.assign(this, {
      free,
      score: 0,
      time: 0,
      yaw,
      pitch: 0,
      bank: 0,
      hp: 3,
      speed: 210,
      cd: 0,
      ecm: 0,
      flare: 0,
      p: new V(channel(z), y, z),
      bots: [],
      rockets: [],
      lock: null,
      flash: 0,
      warning: '',
      result: '',
      distance: 0,
      wave: 0,
      next: 10,
      dir: direction(yaw, 0),
      total: level.squads.reduce((a, b) => a + b),
      shots: 0,
      kills: 0,
      noteUntil: 0,
      auto: false,
      load: 1,
    })
    if (free && slot) {
      this.p.addScaledVector(right(yaw), (slot % 2 ? -1 : 1) * Math.ceil((slot % 8) / 2) * 31)
      this.p.y += Math.floor(slot / 8) * 42
    }
    if (!free) this.spawn()
  }
  spawn() {
    let count = this.level.squads[this.wave++]
    for (let i = 0; i < count; i++) {
      let first = this.wave === 1,
        dist = first ? 975 + 570 * i : 3950 + 980 * i
      let yaw = this.yaw
      if (wall(probe(this.p, direction(yaw, 0), dist)) > 27500) yaw = angle(this.p.clone().negate())
      let p = probe(this.p, direction(yaw, 0), dist)
      p.addScaledVector(right(yaw), (i === 1 ? -1 : i === 2 ? 1 : 0) * (first ? 340 : 940))
      p.y = max(this.p.y + i * 93 + (first ? 0 : 310), 360, surface(p.x, p.z) + 420)
      let facing = first ? yaw : angle(this.p.clone().sub(p))
      this.bots.push({
        i,
        p,
        yaw: facing,
        pitch: 0,
        bank: 0,
        age: 0,
        dir: direction(facing, 0),
        speed: this.level.speed,
        aim: 0,
        breakUntil: 0,
        track: this.p.clone(),
        velocity: this.dir.clone().multiplyScalar(this.speed),
        seen: this.time,
        cool: 0,
      })
    }
    this.next = this.time + (this.wave === 1 ? 5 : 2.5)
  }
  shoot(bot) {
    let enemy = !!bot,
      aim = enemy ? this : this.lock,
      d = (bot || this).dir.clone(),
      p = (bot || this).p.clone()
    if (!enemy) {
      if (this.cd > 0) return
      const side = this.rail ? -4.7 : 4.7
      p.addScaledVector(right(this.yaw).applyAxisAngle(this.dir, -this.bank), side)
      p.y -= 0.56
      this.rail = !this.rail
      this.cd = 1.24
      this.shots++
    }
    this.rockets.push({ p, aim, enemy, d, age: 0, speed: enemy ? 355 : 580 })
    this.event(enemy ? 'incoming' : 'launch', p)
  }
  finish(text) {
    if (!this.result) {
      this.result = text
      this.event('end', this.p)
    }
  }
  step(dt, input = {}) {
    if (this.result) return
    while (dt > 1 / 60 + 1e-8 && !this.result) {
      this.step(1 / 60, input)
      dt -= 1 / 60
    }
    if (dt <= 0 || this.result) return
    this.time += dt
    for (let k of ['flash', 'cd', 'ecm', 'flare']) this[k] = max(0, this[k] - dt)
    let a = clamp(input.x || 0),
      b = clamp(input.y || 0)
    let boundary = (this.auto = wall(this.p) > (this.auto ? 26600 : 27600))
    if (boundary) {
      a = clamp(wrap(this.yaw - angle(this.p.clone().negate())) * 3)
      b = max(b, 0.36)
    }
    const speed = this.speed,
      command = input.brake ? 125 : input.boost ? 324 : 250
    const drag = abs(this.bank) * abs(this.bank) * (0.035 * speed) + max(0, this.load - 3) * 0.91
    let accel =
      max(-78, min(input.boost ? 75 : 48, (command - speed) * 1.16)) -
      17.4 * sin(this.pitch) -
      drag -
      5 * (1 - cos(this.bank))
    this.speed = max(115, min(352, speed + dt * accel))
    const power = sat((speed - 90) / 85),
      turnFactor = min(0.76, 139 / speed)
    const authority = 0.61 + 0.39 * power
    let rollCommand = clamp((-a * 1.21 - this.bank) * 2.03) * 2.41 * authority
    this.rollRate = mix(this.rollRate, rollCommand, 1 - exp(-dt * 11.35))
    this.bank = clamp((this.bank + dt * this.rollRate) / 1.26) * 1.26
    const oldPitch = this.pitch
    const q = (speed * speed) / (215 * 215)
    const stallSpeed = 107 / Math.sqrt(max(0.43, cos(this.bank)))
    this.buffet = sat((stallSpeed + 10 - speed) / 28)
    this.alpha = mix(
      this.alpha,
      min(0.188, (0.024 * min(this.load, 4.5)) / max(0.35, q)),
      1 - exp(-dt * 4),
    )
    const pitchGoal =
      this.p.y > 5950
        ? -0.26
        : b * (0.65 + 0.31 * power) - 0.075 * (1 - cos(this.bank)) - 0.29 * this.buffet
    const rate = clamp((pitchGoal - this.pitch) * 3.42) * min(0.96, 172 / speed)
    this.pitchRate = mix(this.pitchRate, rate, 1 - exp(-dt * 10))
    this.pitch += this.pitchRate * dt
    this.yaw += sin(this.bank) * turnFactor * (0.72 + 0.28 * power) * (1 - 0.41 * this.buffet) * dt
    const felt = hypot(
      cos(this.pitch) + ((this.pitch - oldPitch) * speed) / (dt * 23),
      (sin(this.bank) * turnFactor * speed) / 23,
    )
    this.load = mix(this.load, felt, 1 - exp(-dt * 8.33))
    this.dir = direction(this.yaw, this.pitch)
    this.p.addScaledVector(this.dir, this.speed * dt)
    this.distance += this.speed * dt
    let side = right(this.yaw).applyAxisAngle(this.dir, -this.bank)
    for (let q of [
      this.p,
      probe(this.p, side, -7.3),
      probe(this.p, side, 7.3),
      probe(this.p, this.dir, 9),
    ]) {
      if (impact(q)) {
        this.finish(
          q.y < 4 ? 'Касание воды' : obstacle(q) ? 'Столкновение с мостом' : 'Столкновение со склоном',
        )
        return
      }
    }
    if (wall(this.p) > 30000) {
      this.finish('За границей карты')
      return
    }
    let danger = this.p.y < 46
    for (let i = 1; i <= 14 && !danger; i++) {
      let pt = probe(this.p, this.dir, this.speed * i * 0.165)
      danger = pt.y < 35 || surface(pt.x, pt.z) + 38 > pt.y || obstacle(pt)
    }
    this.warning = boundary
      ? 'Граница · авторазворот'
      : danger
        ? 'Набери высоту'
        : this.buffet > 0.37
          ? 'Малая скорость · снизь крен'
          : this.load > 7.25
            ? 'Перегрузка · отпусти штурвал'
            : ''
    let target = null,
      best = -100,
      attacker = null,
      priority = -1
    for (let bot of [...this.bots]) {
      flyBot(bot, this, dt)
      if (impact(bot.p)) {
        this.event('burst', bot.p)
        this.down(bot)
        if (this.result) return
        continue
      }
      let rel = bot.p.clone().sub(this.p),
        range = rel.length(),
        dot = rel.normalize().dot(this.dir)
      if (range < 17.2) {
        this.event('burst', this.p)
        this.finish('Столкновение в воздухе')
        return
      }
      let quality = dot - range * 0.000046 + (bot === this.lock ? 0.027 : 0)
      let visible = range < 3400 && clear(this.p, bot.p)
      if (
        visible &&
        dot > 0.905 &&
        range < 3100 &&
        quality > best &&
        !this.rockets.some((r) => r.aim === bot)
      ) {
        best = quality
        target = bot
      }
      let align = -bot.dir.dot(rel)
      let good =
        visible &&
        range > 740 &&
        range < 3150 &&
        align > 0.913 &&
        bot.mode !== 'evade' &&
        bot.cool < this.time
      bot.aim = good ? bot.aim + dt : 0
      let score = align + (3200 - range) * 0.00008
      if (bot.aim >= this.level.aim && score > priority) {
        attacker = bot
        priority = score
      }
    }
    this.lock = target
    if (input.fire) this.shoot()
    if (attacker && this.time >= this.next) {
      this.shoot(attacker)
      attacker.cool = this.time + this.level.interval * 1.45
      attacker.aim = 0
      this.next = this.time + this.level.interval
    }
    if (input.flare && this.ecm <= 0) {
      this.flare = 2.2
      this.ecm = 5.25
      this.event('flare', this.p)
    }
    for (let r of [...this.rockets]) {
      r.age += dt
      if (r.enemy && this.flare > 0 && r.aim) {
        r.aim = null
        r.d.y -= 0.65
        r.d.normalize()
      }
      let last = r.p.clone()
      r.speed = min(r.enemy ? 440 + this.rank * 24 : 801, r.speed + dt * 305)
      if (r.aim && r.age > 0.18 && r.age % 0.15 < dt && !clear(r.p, r.aim.p)) r.aim = null
      if (r.aim) {
        let lead = r.aim.p.clone().sub(r.p),
          range = lead.length()
        lead.addScaledVector(r.aim.dir, min(0.92, range / r.speed) * r.aim.speed * 0.88).normalize()
        let angle = r.d.angleTo(lead),
          step = (r.enemy ? 0.87 + 0.17 * this.rank : 2.67) * dt
        if (angle > 2.14) r.aim = null
        else if (angle <= step) r.d.copy(lead)
        else r.d.applyAxisAngle(new V().crossVectors(r.d, lead).normalize(), step)
      }
      r.p.addScaledVector(r.d, dt * r.speed)
      this.event('trail', last, r.p)
      let crash = impact(r.p) || impact(last.clone().lerp(r.p, 0.5))
      let victim = crash
        ? null
        : r.enemy
          ? r.aim && r.p.distanceTo(this.p) < 26
            ? this
            : null
          : this.bots.find((b) => r.p.distanceTo(b.p) < 32)
      if (victim || crash || r.age > 8.6) {
        this.rockets.splice(this.rockets.indexOf(r), 1)
        if (victim || crash) this.event('burst', r.p)
        if (victim === this) {
          this.flash = 1
          this.hp--
          if (!this.hp) {
            this.finish('Самолёт повреждён')
            return
          }
        } else if (victim) {
          this.kills++
          this.down(victim)
          if (this.result) return
        }
      }
    }
    if (this.rockets.some((r) => r.enemy && r.aim)) this.warning = 'Ракета! Выпусти ловушки'
  }
  down(bot) {
    this.bots.splice(this.bots.indexOf(bot), 1)
    this.score++
    for (let m of this.rockets) if (m.aim === bot) m.aim = null
    if (bot === this.lock) this.lock = null
    if (!this.bots.length) {
      if (this.wave === this.level.squads.length) {
        this.finish('Победа')
        return
      }
      this.spawn()
      this.event('wave', this.p)
      this.note = 'Волна ' + this.wave + ' · новые цели'
      this.noteUntil = this.time + 2
    }
  }
}
