export const clamp = (v, l, h) => Math.min(h, Math.max(l, v)),
  SIZE = 96,
  FINISH = 12000,
  STEP = 600
const { sin, cos, abs, min, max, atan, exp } = Math
export function random(i) {
  let x = (i * 362437 + 608135816) | 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) | 0
    return (x >>> 0) / 4294967296
  }
}
export function road(r) {
  const center = (d) =>
    r
      ? 29 * sin(d * 0.011) + 14 * sin(d * 0.024) - 5 * sin(d * 0.043)
      : 32 * sin(0.006 * d) + 9 * sin(0.016 * d) - 12 * sin(0.012 * d)
  const angle = (d) => atan((center(d + 1) - center(d - 1)) * 0.5)
  const level = (d) =>
    r
      ? 5 * sin(0.016 * d) + 9 * sin(0.007 * d) + 1.2 * sin(0.032 * d)
      : 4 * cos(0.01 * d) + 6 * cos(0.005 * d) + 1.4 * cos(0.026 * d)
  const section = (d) => ((Math.floor(d / SIZE) % 48) + 48) % 48
  const zone = (d) => {
    let s = section(d)
    return r
      ? ['Перевал', 'Медное ущелье', 'Сосновый бор', 'Волчья гряда'][Math.floor(s / 12)]
      : s < 5 || s >= 44
        ? 'Озёрный край'
        : s < 12
          ? 'Сосновка'
          : s < 18
            ? 'Старая пристань'
            : s < 27
              ? 'Янтарные поля'
              : s < 37
                ? 'Берёзовый лес'
                : 'Дальние холмы'
  }
  const lake = (d) => !r && (section(d) < 5 || section(d) >= 44)
  const wide = r ? 6.6 : 4.55
  const oldHeight = (u, d) => {
    let a = max(0, abs(u) - wide - 0.7)
    if (lake(d) && u < -10) return level(d) - 0.27 - 0.006 * a
    return (
      level(d) +
      a *
        (0.025 +
          0.028 * sin(0.063 * d + 0.07 * u) +
          0.027 * sin(0.29 * u + d * 0.09) +
          (r
            ? (0.32 + 0.14 * cos(d * 0.023 + u * 0.021)) * min(a / 24, 1)
            : u < 0 && lake(d)
              ? -0.14
              : 0.013))
    )
  }
  // A bounded lake and traversable plains beyond either bank.
  const pond = (u, d) => {
    let v = ((((d + 2256) % 4608) + 4608) % 4608) - 2304
    return Math.hypot((u + 80) / 68, v / 418)
  }
  const trail = (u, d) =>
    Math.abs(((((d - 132 - 28 * sin(u * 0.009) + 3840000) % 384) + 384) % 384) - 192)
  const height = (u, d) => {
    if (r) return oldHeight(u, d)
    let f = clamp((abs(u) - 6) / 76, 0, 1),
      x = u + center(d)
    let field =
      7.8 * sin(x * 0.009 + d * 0.005) +
      4.6 * cos(d * 0.018 - x * 0.008) +
      2.1 * sin(x * 0.031 + d * 0.024) +
      0.24 * sin(x * 0.147 + d * 0.083)
    let slope = level(d) + (field - level(d)) * f * f * (3 - 2 * f)
    let a = pond(u, d),
      shore = clamp((a - 1) * 7, 0, 1)
    return a > 1.15 ? slope : shore * slope + (1 - shore) * (level(d) - 0.82)
  }
  return { center, angle, level, height, section, zone, lake, wide, pond, trail }
}
export class Drive {
  constructor(r) {
    this.r = r
    Object.assign(this, road(r))
    this.assist = 1.95
    this.heading = this.angle(0)
    this.yawSpeed = this.drift = this.spin = this.damage = this.shock = this.accel = this.stun = 0
    this.dents = [0, 0, 0, 0]
    this.crash = null
    this.lift = this.vy = 0
    this.d = 0
    this.u = r ? 2 : 1.95
    this.v =
      this.slip =
      this.steer =
      this.time =
      this.travel =
      this.impact =
      this.hits =
      this.penalty =
        0
    this.boost = 1
    this.next = STEP
    this.obstacles = []
    this.place = 6
    this.note = ''
    this.until = 0
    this.cars = Array.from({ length: r ? 5 : 8 }, (_, i) => ({
      d: r ? 7 + i * 8 : 65 + i * 72,
      u: r ? (i % 2 ? 2.65 : -2.65) : i % 3 === 2 ? 2.12 : -2.12,
      v: r ? 0 : i % 3 === 2 ? 14 + i : -15 - i,
      i,
      side: i % 2 ? 1 : -1,
    }))
  }
  say(s, t = 1.7) {
    this.note = s
    this.until = this.time + t
  }
  recover() {
    this.damage = this.spin = this.drift = this.stun = this.yawSpeed = this.accel = 0
    this.dents.fill(0)
    this.crash = null
    this.heading = this.angle(this.d)
    this.u = this.r ? 0 : 2.18
    for (
      let n = 0;
      n < 6 && this.cars.some((c) => abs(c.u - this.u) < 2.25 && abs(c.d - this.d) < 5);
      n++
    )
      this.d -= 6
    this.lift = this.vy = this.slip = this.v = this.steer = 0
    this.impact = 0.45
    if (this.r) this.penalty += 2
    this.say(this.r ? 'Возврат на трассу  +2 с' : 'Снова на дороге')
  }
  get yaw() {
    return this.r ? this.angle(this.d) + this.slip + this.spin * 0.19 : this.heading
  }
  hit(side, speed, delta = abs(this.v - speed), region = this.v >= 0 ? 0 : 1) {
    if (this.impact > 0) return
    let dv = min(60, delta),
      hard = clamp((dv - 2) / 32, 0, 1)
    if (dv < 1.5) {
      this.v = speed
      return
    }
    this.impact = 0.39 + hard * 0.45
    this.hits++
    this.shock = hard
    this.crash = {
      time: this.time,
      x: this.center(this.d) + this.u,
      y: this.height(this.u, this.d),
      d: this.d,
      yaw: this.yaw,
      region,
      hard,
    }
    let dent = clamp((dv - 2) ** 2 / 1480, 0, 0.82)
    this.dents[region] = min(1, this.dents[region] + dent * 1.6)
    this.damage = min(1, this.damage + dent)
    this.spin = side * hard * (this.r ? 3.1 : 4.1)
    this.slip = side * 0.44 * hard
    this.drift = side * 0.68 * hard
    this.v = speed
    this.stun = hard * 0.59
    this.say(
      this.damage >= 1 ? 'Авария · R или ↺ для ремонта' : dv > 19 ? 'Сильный удар' : 'Касание',
      1.26,
    )
  }
  step(dt, k) {
    if (this.finish) return
    this.time += dt
    this.impact = max(0, this.impact - dt)
    let { d, u, v, r, wide } = this
    this.spin *= exp(-2.7 * dt)
    this.stun = max(0, this.stun - dt)
    let dirt = abs(u) > wide && (r || this.trail(u, d) > 3.6),
      throttle = k.up ? 1 : 0,
      brake = k.down ? 1 : 0,
      turn = (k.right ? 1 : 0) - (k.left ? 1 : 0)
    this.turbo = !!(
      !this.stun &&
      this.damage < 0.93 &&
      r &&
      k.boost &&
      this.boost > 0 &&
      !brake &&
      v > 6 &&
      !dirt
    )
    this.boost = clamp(this.boost + dt * (this.turbo ? -0.225 : k.boost ? 0 : 0.043), 0, 1)
    let acc =
      (throttle || this.turbo ? (v < 0 ? 13 : r ? 10 : 6.5) : 0) -
      brake * (v > 0.4 ? (this.wet ? 14 : 17) : 5) +
      (this.turbo ? 12 : 0)
    if (this.damage >= 1 || this.stun > 0) acc = 0
    else if (acc > 0) acc *= 1 - 0.4 * this.damage
    this.accel += (acc - this.accel) * (1 - exp(-dt * 6))
    if (this.damage >= 1) v *= exp(-dt * 4)
    v += dt * (acc - v * abs(v) * (dirt ? 0.019 : r ? 0.0042 : 0.005) - v * (dirt ? 0.13 : 0.012))
    if (!acc) v = Math.sign(v) * max(0, abs(v) - dt * 1.1)
    this.v = v = clamp(v, -9, r ? 63 : 39)
    this.steer += ((this.stun ? 0 : turn) - this.steer) * (1 - exp(-dt * 6))
    let grip = dirt ? 3.4 : k.drift ? 2.1 : this.wet ? 4.84 : 6.1
    if (!r) {
      // Speed-sensitive bicycle steering with a damped tyre slip angle.
      let steerAngle = (0.59 * this.steer) / (1 + abs(v) * 0.082)
      let yaw = clamp((v * Math.tan(steerAngle)) / 2.46, -1.16, 1.16)
      let diff = Math.atan2(sin(this.angle(d) - this.heading), cos(this.angle(d) - this.heading))
      if (turn || abs(u) > wide || this.impact > 0) this.assist = clamp(u, -3.31, 3.31)
      if (!turn && v > 0 && abs(diff) < 0.24 && abs(u) < wide && this.impact <= 0)
        yaw =
          diff * 2.95 +
          (this.angle(d + v * 0.13) - this.angle(d)) / 0.13 +
          clamp((this.assist - u) * 0.135, -0.28, 0.28)
      this.yawSpeed += (yaw - this.yawSpeed) * (1 - exp(-grip * dt))
      this.heading += (this.yawSpeed + this.spin) * dt
      let slide = clamp(
        -this.yawSpeed * abs(v) * (k.drift ? 0.029 : dirt ? 0.012 : this.wet ? 0.009 : 0.006),
        -0.79,
        0.79,
      )
      this.drift += (slide - this.drift) * (1 - exp(-grip * dt))
      this.slip = this.heading - this.angle(this.d)
      this.v *= exp(-dt * (abs(this.drift) * 0.46 + (k.drift ? 0.84 : 0)))
      let a = this.heading + this.drift
      this.d += this.v * cos(a) * dt
      this.u += this.v * sin(a) * dt + this.center(d) - this.center(this.d)
      this.travel += abs(this.v) * dt
      if (this.pond(this.u, this.d) < 0.963) {
        this.d = d
        this.u = u
        this.v = 0
        this.say('Берег озера · Сдай назад', 1)
      }
    } else {
      let curve = (this.angle(d + 4) - this.angle(d - 4)) / 8
      this.slip +=
        ((this.steer * (k.drift ? 0.77 : 0.55)) / (1 + abs(v) * 0.016) -
          this.slip -
          curve * v * (r ? 0.09 : 0.045)) *
        (1 - exp(-dt * grip))
      if (k.drift) this.v *= exp(-dt * 0.5)
      this.u += v * sin(this.slip + this.spin * 0.116) * dt
      this.d += v * cos(this.slip) * cos(this.angle(d)) * dt
      this.travel += abs(v) * dt
    }
    let slope = (this.level(this.d + 2) - this.level(this.d - 2)) * 0.25
    let prevSlope = (this.level(d + 2) - this.level(d - 2)) * 0.25
    this.vy += (prevSlope - slope) * v - 9.81 * dt
    this.lift += this.vy * dt
    if (this.lift <= 0) {
      this.lift = 0
      this.vy = 0
    }
    if (r && abs(this.u) > 14) {
      let a = -Math.sign(this.u)
      this.u = -13.94 * a
      this.hit(a, v * 0.42, abs(v) * 0.56, a > 0 ? 2 : 3)
    }
    // Three contact discs along the vehicle. Resolve overlap against static boxes.
    let X = this.u + this.center(this.d),
      sa = sin(this.yaw),
      ca = cos(this.yaw)
    for (let obj of this.obstacles) {
      if (abs(obj.d - this.d) > obj.z + 3.26 || abs(obj.u - this.u) > obj.x + 4.3) continue
      let bx = this.center(obj.d) + obj.u,
        bz = obj.d
      for (let arm of [1, 0, -1]) {
        let armLen = arm * (r ? 1.24 : 1.13),
          x = X + sa * armLen,
          z = this.d + ca * armLen
        let dx = x - clamp(x, bx - obj.x, bx + obj.x),
          dz = z - clamp(z, bz - obj.z, bz + obj.z)
        let rad = r ? 1.04 : 0.83,
          n = Math.hypot(dx, dz)
        if (n >= rad) continue
        if (n < 0.0001) {
          dx = -sa * Math.sign(v || 1)
          dz = -ca * Math.sign(v || 1)
        } else {
          dx /= n
          dz /= n
        }
        let normal = sa * dx + ca * dz,
          tangent = dx * ca - dz * sa
        X += dx * (rad - n + 0.015)
        this.d += dz * (rad - n + 0.015)
        this.u = X - this.center(this.d)
        if (normal * this.v < 0) {
          let dv = abs(this.v) * max(0.14, abs(normal))
          this.hit(
            Math.sign(tangent) || 1,
            this.v * (0.69 - abs(normal) * 0.91),
            dv,
            abs(normal) > 0.63 ? (normal < 0 ? 0 : 1) : tangent > 0 ? 2 : 3,
          )
          if (this.impact > 0 && abs(normal) > 0.75 && this.v * normal < 0) this.v = 0
        }
      }
    }
    for (let c of this.cars) {
      if (r) {
        if (c.done) continue
        let bend = abs(this.angle(c.d + 62) - this.angle(c.d + 10))
        let target = clamp(39 + c.i * 1.48 + sin(c.d * 0.014 + c.i) * 2 - 11 * bend, 29, 48)
        let line = clamp(
          c.side * 2.9 + 1.28 * sin(c.d * 0.019 + c.i) - this.angle(c.d + 17),
          -4.65,
          4.65,
        )
        for (let a of [...this.cars, this]) {
          if (a === c || a.d <= c.d || a.d - c.d > 15 || abs(a.u - c.u) > 2.2) continue
          let pass = a.u > 0 ? -1 : 1
          line = pass * 3.75
          if (a.d - c.d < 6) target = min(target, max(12, a.v - 1.4))
        }
        c.u += clamp(line - c.u, -dt * 4, dt * 4)
        c.v += clamp(target - c.v, -dt * 10, dt * (7.65 + c.i * 0.24))
        c.d += c.v * cos(this.angle(c.d)) * dt
        if (c.d >= FINISH) c.done = this.time
      } else {
        c.d += c.v * dt
        if (c.d < this.d - 316) c.d = this.d + 315 + c.i * 13
        if (c.d > this.d + 492) c.d = this.d - 309
      }
      if (abs(c.d - this.d) < (r ? 4.46 : 3.93) && abs(c.u - this.u) < (r ? 2.27 : 1.69)) {
        let longitudinal = Math.cos(this.yaw - this.angle(this.d))
        let rel = Math.hypot(this.v * longitudinal - c.v, this.v * sin(this.yaw - this.angle(this.d)))
        if (this.d < c.d && abs(c.u - this.u) < (r ? 1.71 : 1.29) && longitudinal > 0.68) {
          this.d = c.d - (r ? 4.48 : 3.94)
          let carry = c.v < 0 ? -max(2, min(8, rel * 0.14)) : this.v * 0.22 + c.v * 0.58
          this.hit(c.u > this.u ? -1 : 1, carry, rel, 0)
          if (r) c.v = clamp(c.v + rel * 0.21, 5, 49)
          if (c.v < 0) {
            this.u = c.u + (this.u >= c.u ? 1.83 : -1.83)
          }
          continue
        }
        let a = Math.sign(this.u - c.u) || 1
        this.u = c.u + (r ? 2.31 : 1.76) * a
        this.hit(a * Math.sign(v || 1), v * 0.7, rel * 0.53, a > 0 ? 2 : 3)
        if (r) c.v *= 0.87
      }
    }
    if (r) {
      this.place = 1 + this.cars.filter((c) => c.d > this.d).length
      if (this.d >= this.next) {
        if (abs(this.u) > wide) {
          this.d = this.next - 14
          this.recover()
          this.say('Вне ворот  +2 с')
          return
        }
        if (this.next === FINISH) {
          this.finish = this.time + this.penalty
          this.place =
            1 +
            this.cars.filter(
              (c) =>
                (c.done && c.done <= this.finish) ||
                (!c.done && this.time + (FINISH - c.d) / max(1, c.v) < this.finish),
            ).length
          return
        }
        this.say('Ворота ' + this.next / STEP + '   ·   Турбо +20%')
        this.next += STEP
        this.boost = min(1, this.boost + 0.2)
      }
    }
  }
}
