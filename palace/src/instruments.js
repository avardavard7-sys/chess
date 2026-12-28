import { V, PI, min, max, abs, cos, sin, sat, channel, height, bridges } from './range.js'
export function chart(q, s, others = []) {
  const n = 248
  q.canvas.width = q.canvas.height = n
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let h = height(((i - 124) * 60000) / n, ((j - 124) * 60000) / n)
      q.fillStyle = h < 0 ? '#16577c' : 'hsl(210 22% ' + (21 + Math.min(65, h / 56)) + '%)'
      q.fillRect(i, j, 1, 1)
    }
  q.translate(124, 124)
  for (let i = -3; i <= 3; i++) {
    q.fillStyle = '#dfeaff25'
    q.fillRect(i * 41, -124, 1, n)
    q.fillRect(-124, i * 41, n, 1)
  }
  let k = n / 60000
  for (let b of bridges) {
    q.fillStyle = '#fbecad'
    q.fillRect(b.x * k - 5, b.z * k, 10, 2)
  }
  for (let { air } of others) {
    q.fillStyle = '#72ffe7'
    q.fillRect(air.x * k - 2, air.z * k - 2, 5, 5)
  }
  for (let b of s.bots) {
    q.fillStyle = '#ff725b'
    q.fillRect(b.p.x * k - 2, b.p.z * k - 2, 4, 4)
  }
  q.translate(s.p.x * k, s.p.z * k)
  q.rotate(-s.yaw)
  q.fillStyle = '#ffcd54'
  q.beginPath()
  q.moveTo(0, -10)
  q.lineTo(6, 6)
  q.lineTo(0, 4)
  q.lineTo(-6, 6)
  q.fill()
}
export function display(q, s, c, w, h, touch) {
  let W = w / 2,
    H = h / 2,
    A = '#ffce65',
    white = '#fffefa',
    red = '#ff7757',
    mint = '#7dffef',
    navy = '#061b32b3',
    compact = w < 660
  q.clearRect(0, 0, w, h)
  function label(str, x, y, size = 12, color = white, align = 'center', font = 'Arial') {
    q.font = 'bold ' + size + 'px ' + font
    q.textAlign = align
    q.fillStyle = color
    q.shadowColor = '#041628'
    q.shadowBlur = 4
    q.fillText(str, x, y)
    q.shadowBlur = 0
  }
  function line(x, y, a, b, color = white, l = 1.5) {
    q.strokeStyle = color
    q.lineWidth = l
    q.beginPath()
    q.moveTo(x, y)
    q.lineTo(a, b)
    q.stroke()
  }
  function circle(x, y, r, color, l = 1) {
    q.strokeStyle = color
    q.lineWidth = l
    q.beginPath()
    q.arc(x, y, r, 0, 2 * PI)
    q.stroke()
  }
  function card(x, y, a, b, col = navy) {
    q.fillStyle = col
    q.beginPath()
    q.roundRect(x, y, a, b, 8)
    q.fill()
  }
  let x = compact ? 13 : 22,
    y = compact ? 18 : 22
  card(x, y, compact ? 164 : 194, 52)
  label(
    s.squad
      ? 'В БОЮ  ' +
          (s.bots.length + Number(s.hp > 0)) +
          '   /   ' +
          Math.max(0, Math.ceil(300 - s.time)) +
          ' с'
      : s.free
        ? 'СВОБОДНЫЙ ПОЛЁТ'
        : 'ВОЛНА  ' + s.wave + ' / ' + s.level.squads.length + '   •   ЦЕЛИ  ' + s.score + '/' + s.total,
    x + 12,
    y + 20,
    compact ? 10 : 12,
    white,
    'left',
  )
  for (let i = 0; i < 3; i++)
    card(x + 12 + (compact ? 43 : 53) * i, y + 31, compact ? 38 : 47, 7, i < s.hp ? mint : '#97b4ba77')
  let cx = W,
    cy = H
  const cc = s.dir.clone().multiplyScalar(1200).add(s.p).project(c)
  cx = (cc.x + 1) * W
  cy = (1 - cc.y) * H
  q.shadowBlur = 3
  q.shadowColor = '#041524'
  circle(cx, cy, 18, '#ffffffbf', 1.4)
  circle(cx, cy, 1.5, white, 2)
  for (let t of [-1, 1]) {
    line(cx + 11 * t, cy, cx + 28 * t, cy)
    line(cx, cy + 11 * t, cx, cy + 23 * t)
  }
  q.shadowBlur = 0
  let off = null
  for (let b of s.bots) {
    let v = b.p.clone().project(c),
      x = W + v.x * W,
      y = H - v.y * H,
      d = b.p.distanceTo(s.p),
      chosen = b === s.lock,
      col = chosen ? mint : red
    if (v.z > 1 || v.z < 0 || x < 18 || x > w - 18 || y < 61 || y > h - 55) {
      if (!off || off.d > d) off = { d, b }
      continue
    }
    let r = chosen ? 16 : 10
    q.shadowColor = '#0a1129'
    q.shadowBlur = 4
    for (let t of [-1, 1]) {
      line(x - r, y, x, y + t * r, col, 2)
      line(x + r, y, x, y + t * r, col, 2)
    }
    if (chosen) circle(x, y, r + 5, col, 1.5)
    if (b.aim > 0.08) {
      q.beginPath()
      q.arc(x, y, r + 8, -PI / 2, -PI / 2 + 2 * PI * sat(b.aim / s.level.aim))
      q.strokeStyle = '#ff922f'
      q.lineWidth = 3
      q.stroke()
    }
    label(
      (b.nick ? b.nick + ' · ' + b.hp + '   ' : '') + (d / 1000).toFixed(1) + ' км',
      x,
      y - r - 9,
      12,
      white,
    )
  }
  if (off && !s.lock) {
    let a = -Math.atan2(off.b.p.x - s.p.x, s.p.z - off.b.p.z) - s.yaw
    let dx = -sin(a),
      dy = -cos(a),
      x = W + dx * W * 0.68,
      y = H + dy * H * 0.59
    q.save()
    q.translate(x, y)
    q.rotate(-a)
    line(-9, 6, 0, -6, red, 4)
    line(9, 6, 0, -6, red, 4)
    q.restore()
    label((off.d / 1000).toFixed(1) + ' км', x, y + 23)
  }
  let by = touch ? h - 234 : h - 88
  let speed = Math.round(s.speed * 3.6)
  if (touch && h < 560) by = 82
  let span = compact ? 90 : 110
  for (let j of [0, 1]) {
    let a = j ? w - span - x : x
    card(a, by, span, 54)
    label(j ? Math.round(s.p.y) : speed, a + span / 2, by + 25, 22, white, 'center', 'monospace')
    label(j ? 'ВЫСОТА · М' : 'КМ/Ч', a + span / 2, by + 43, 10, A)
  }
  let msg =
    s.warning ||
    (s.noteUntil > s.time
      ? s.note
      : s.flare
        ? 'Ловушки выпущены'
        : s.time < 4 && s.free
          ? 'Свободный полёт'
          : s.lock
            ? 'Цель захвачена'
            : s.free
              ? ''
              : s.bots.length
                ? 'Держи цель в прицеле'
                : '')
  if (msg) {
    let y = compact ? 90 : 29,
      wide = min(w - 8, msg.length * 7.6 + 26)
    if (!compact && w < 820) y = 83
    if (touch && h < 560 && w < 630) y = h - 50
    card(W - wide / 2, y, wide, 31, s.warning ? '#85271de3' : navy)
    label(msg, W, y + 20, 13, s.warning ? white : mint)
  }
  if (!touch) {
    card(W - min(W - 10, 219), h - 55, min(w - 20, 438), 38)
    label(
      s.free
        ? 'WASD   Полёт     •     Shift   Форсаж     •     M   Карта'
        : 'Пробел  ' +
            (s.cd ? s.cd.toFixed(1) + ' c' : 'Пуск') +
            '    •    F  ' +
            (s.ecm ? s.ecm.toFixed(1) + ' c' : 'Ловушки') +
            '    •    Shift  Форсаж    •    M  Карта',
      W,
      h - 31,
      compact ? 10 : 13,
    )
  }
}
