const { sin, cos, hypot, atan2, min, max } = Math
export const угол = (a) => atan2(sin(a), cos(a))

// Длина хода зависит от размера обода. Центр и оси прощают дрожание пальца.
export function джойстик(x, y, радиус) {
  const длина = hypot(x, y)
  if (длина < 0.14 * радиус || !длина) return [0, 0]
  const сила = min(1, (длина / радиус - 0.14) / 0.86)
  if (Math.abs(x) < длина * 0.105) x = 0
  if (Math.abs(y) < длина * 0.105) y = 0
  const k = сила / hypot(x, y)
  return [x * k, y * k]
}

export function движение(h, v, yaw) {
  const k = 1 / max(1, hypot(h, v))
  return [(h * cos(yaw) + v * sin(yaw)) * k, (v * cos(yaw) - h * sin(yaw)) * k]
}

// Только при движении вперёд в дверях. Поворот модели не управляет камерой.
export function автокамера(yaw, h, v, u, d, ось, dt) {
  if (v < 0.45 || Math.abs(h) > 0.08 || Math.abs(u) > 2.5 || d < 22 || d > 29) return yaw
  const разница = угол(ось - yaw)
  if (Math.abs(разница) > 0.18) return yaw
  return угол(yaw + разница * (1 - Math.exp(-3 * dt)))
}
