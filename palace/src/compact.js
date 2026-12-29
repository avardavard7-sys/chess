import { крайАтриума } from './галерея.js'
import { переход, конец, стол1, стол2, осьСтола } from './пространство.js'
import { Round } from './round.js'
import { Drive } from './road.js'
import { Sortie } from './sortie.js'
import { прозвища } from './жители.js'
const { min, max, round, sin, cos } = Math
export function compactHall() {
  document.body.classList.add('compact')
  const domElement = document.createElement('canvas'),
    c = domElement.getContext('2d')
  return {
    domElement,
    setPixelRatio() {},
    setSize(w, h) {
      domElement.width = w
      domElement.height = h
    },
    draw(x, y, l, rooms, users, coins, spots, trees, me) {
      const w = domElement.width,
        h = domElement.height,
        u = max(8, min(w / 43, h / 49, 19))
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.fillStyle = '#082722'
      c.fillRect(0, 0, w, h)
      c.translate(w / 2 - x * u, h * 0.54 + y * u)
      c.textAlign = 'center'
      function dot(a, b, r, col) {
        c.fillStyle = col
        c.beginPath()
        c.arc(a * u, -b * u, r, 0, 7)
        c.fill()
      }
      dot(0, 0, 26 * u, '#ba9053')
      dot(0, 0, 25.8 * u, '#cdb594')
      dot(0, 0, 24 * u, '#f2e1bc')
      if (l) {
        c.beginPath()
        for (let i = 0; i < 192; i++) {
          const a = i * Math.PI / 96, r = крайАтриума(cos(a), sin(a)) * u
          c.lineTo(r * cos(a), r * sin(a))
        }
        c.closePath()
        c.fillStyle = '#103b32'
        c.fill()
      }
      for (const r of rooms.filter((r) => r.l === l)) {
        c.save()
        c.rotate(-r.v)
        c.fillStyle = '#b8935f'
        c.fillRect(-9 * u, -переход * u, 18 * u, (переход - 25) * u)
        c.fillRect(-15.4 * u, -(конец + 0.4) * u, 30.8 * u, (конец + 0.4 - переход) * u)
        c.fillStyle = '#225848'
        c.fillRect(-8.55 * u, -(переход + 0.1) * u, 17.1 * u, (переход - 25.52) * u)
        c.fillRect(-14.98 * u, -конец * u, 29.96 * u, (конец - переход) * u)
        c.fillStyle = r.open ? '#fff4bd' : '#d19339'
        c.fillRect(-2 * u, -26 * u, 4 * u, 1.65 * u)
        for (const [v, d] of [[0, 30], [-осьСтола, стол1], [осьСтола, стол1], [-осьСтола, стол2], [осьСтола, стол2]]) {
          c.fillStyle = '#ceaa66'
          c.fillRect((v - 1.4) * u, -(d + 0.5) * u, u * 2.8, u)
        }
        c.restore()
        c.fillStyle = '#fff3dc'
        c.font = 'bold 15px system-ui'
        c.fillText(r.name, -r.S * 30 * u, -r.C * 30 * u, 14 * u)
      }
      for (const a of [-13.5, 13.5])
        for (let j = -11; j <= 11; j++) {
          c.fillStyle = j % 2 ? '#b48858' : '#9c734d'
          c.fillRect((a - 1.3) * u, j * u, 2.6 * u, u + 1)
        }
      for (const [a, b, z] of trees)
        if (Math.abs(z - l * 8) < 0.15) {
          dot(a, b, u * 1.1, '#1e6453')
          dot(a - 0.25, b + 0.25, u * 0.75, '#508c66')
        }
      dot(0, 0, 4.3 * u, '#967043')
      dot(0, 0, 4 * u, '#103b32')
      c.fillStyle = '#f9d48c'
      c.font = 4 * u + 'px Georgia'
      c.fillText('♞', 0, 1.4 * u)
      spots.forEach(([z, a, b], i) => {
        if (z === l && coins[i].visible) {
          c.shadowBlur = 12
          c.shadowColor = 'orange'
          dot(a, b, 7, '#ea9823')
          dot(a, b, 4, '#fff7a2')
          c.shadowBlur = 0
        }
      })
      for (const p of users)
        if (p.id !== me && p.online && Math.abs(p.z - l * 8) < 4) {
          dot(p.x, p.y, 10, '#3966ad')
          c.fillStyle = '#10261f'
          c.font = 'bold 13px system-ui'
          c.fillText(p.name, p.x * u, -p.y * u - 15)
        }
      dot(x, y, 14, 'white')
      dot(x, y, 11, '#0d8068')
      c.fillStyle = 'white'
      c.font = 'bold 12px system-ui'
      c.fillText('Я', x * u, -y * u + 4)
    },
  }
}
export function liteGame(match, mode, nick = 'Я', onclose = () => {}, спутник = '') {
  const air = mode === 'air',
    race = mode === 'race',
    solo = !match
  const root = document.createElement('dialog')
  root.id = air ? 'flight' : 'racing'
  root.className = 'liteGame'
  const canvas = document.createElement('canvas'),
    q = canvas.getContext('2d'),
    keys = {},
    events = new AbortController()
  document.body.append(root)
  root.append(canvas)
  root.showModal()
  let raf,
    prev = performance.now(),
    ended = false
  const stop = () => {
    cancelAnimationFrame(raf)
    events.abort()
    root.close()
    root.remove()
    onclose()
  }
  root.oncancel = (e) => e.preventDefault()
  if (solo) {
    const r = {
      mode,
      round: 1,
      host: 1,
      players: [1],
      slots: [1, -101, -102, -103, -104],
      left: [],
      names: [nick, ...прозвища(Math.random, 4, [nick, спутник]).map((имя, и) => (и || !спутник ? имя : спутник))],
      start: Date.now() + 3000,
    }
    match = new Round(r, 1, { transmit: () => true }, Date.now, async (k, v) => {
      if (k === 'exit') return stop()
      if (k === 'result') {
        ended = true
        match.label.hidden = false
        match.label.textContent = !v.win
          ? 'Ничья'
          : v.win === 1
            ? 'Победа!'
            : 'Победитель · ' + r.names[r.slots.indexOf(v.win)]
      }
    })
  }
  const g = air ? new Sortie(true) : new Drive(race)
  if (!air) match.setup(g)
  match.bind(root, stop)
  const bindings = {
    ArrowLeft: 'left',
    ArrowUp: 'up',
    ArrowRight: 'right',
    ArrowDown: 'down',
    KeyW: 'up',
    KeyA: 'left',
    KeyD: 'right',
    KeyS: 'down',
    Space: 'fire',
    KeyF: 'flare',
    ShiftLeft: 'boost',
    KeyR: 'repair',
  }
  function key(k, b) {
    keys[k] = b
    if (k === 'repair' && b && !air) g.recover()
  }
  for (const type of ['keydown', 'keyup'])
    window.addEventListener(
      type,
      (e) => {
        if (bindings[e.code]) {
          e.preventDefault()
          key(bindings[e.code], type === 'keydown')
        }
      },
      { signal: events.signal },
    )
  window.addEventListener(
    'blur',
    () => {
      for (let k in keys) keys[k] = false
    },
    { signal: events.signal },
  )
  for (const arr of [
    [
      ['left', '◀'],
      ['right', '▶'],
      ['down', '▼'],
      ['up', '▲'],
    ],
    air
      ? [
          ['boost', 'Тяга'],
          ['flare', 'Ловушки'],
          ['fire', 'Пуск'],
        ]
      : [
          ['repair', 'Ремонт'],
          [race ? 'boost' : 'drift', race ? 'Турбо' : 'Дрифт'],
        ],
  ]) {
    const row = document.createElement('div')
    row.className = 'litePad'
    root.append(row)
    for (const [k, t] of arr) {
      const b = document.createElement('button')
      b.textContent = t
      row.append(b)
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId)
        key(k, true)
      }
      b.onlostpointercapture = b.onpointerup = b.onpointercancel = () => key(k, false)
    }
  }
  function paint(now) {
    let dt = min(0.08, (now - prev) / 1000)
    prev = now
    if (!ended) {
      if (air)
        match.fly(
          g,
          dt,
          {
            x: +!!keys.right - !!keys.left,
            y: +!!keys.up - !!keys.down,
            fire: keys.fire,
            boost: keys.boost,
            flare: keys.flare,
          },
          () => {},
        )
      else match.drive(g, dt, keys)
    }
    let w = innerWidth,
      h = innerHeight
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w
      canvas.height = h
    }
    const cx = w / 2,
      cy = h * 0.54
    q.textAlign = 'center'
    function label(t, x, y, color = '#fff') {
      q.fillStyle = color
      q.font = 'bold 14px system-ui'
      q.shadowColor = '#000'
      q.shadowBlur = 5
      q.fillText(t, x, y, w * 0.9)
      q.shadowBlur = 0
    }
    if (air) {
      const grad = q.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#154485')
      grad.addColorStop(0.54, '#89bddb')
      grad.addColorStop(1, '#295756')
      q.fillStyle = grad
      q.fillRect(0, 0, w, h)
      const scale = min(w, h) / 4500
      for (let i = 0; i < 110; i++) {
        const x = (((i * 331 - g.p.x * scale) % w) + w) % w,
          y = (((i * i * 79 - g.p.z * scale) % h) + h) % h
        q.fillStyle = '#f8fdff23'
        q.beginPath()
        q.ellipse(x, y, 12 + (i % 42), 6 + (i % 19), 0, 0, 7)
        q.fill()
      }
      for (const v of [...g.bots, g]) {
        const x = cx + (v.p.x - g.p.x) * scale,
          y = cy + (v.p.z - g.p.z) * scale
        if (!v.hp) continue
        q.save()
        q.translate(x, y)
        q.rotate(-v.yaw)
        q.fillStyle = v === g ? '#fff' : '#8b1d2e'
        q.beginPath()
        q.moveTo(0, -19)
        for (const [a, b] of [
          [4, -5],
          [18, 7],
          [4, 5],
          [7, 15],
          [0, 12],
          [-7, 15],
          [-4, 5],
          [-18, 7],
          [-4, -5],
        ])
          q.lineTo(a, b)
        q.fill()
        q.restore()
        label(
          v.nick + ' · ' + v.hp + ' ♥',
          max(60, min(w - 60, x)),
          max(110, min(h - 130, y - 25)),
          v === g.lock ? '#ffda85' : 'white',
        )
      }
      for (const m of g.rockets) {
        q.fillStyle = '#ffb637'
        q.beginPath()
        q.arc(cx + (m.p.x - g.p.x) * scale, cy + (m.p.z - g.p.z) * scale, 4, 0, 7)
        q.fill()
      }
      label(
        round(g.p.y) + ' м  ·  ' + round(g.speed * 3.6) + ' км/ч  ·  ' + round(300 - g.time) + ' с',
        cx,
        30,
      )
      label(
        g.warning || (g.lock ? 'Цель · ' + g.lock.nick : '◀ ▶ поворот   ▲ ▼ высота'),
        cx,
        55,
        '#fff1c7',
      )
    } else {
      const scale = min(10, w / 38, h / 51),
        X = (d) => cx + scale * (g.center(d) - g.center(g.d) - g.u),
        Y = (d) => cy - (d - g.d) * scale
      q.fillStyle = '#547d57'
      q.fillRect(0, 0, w, h)
      for (let i = 0; i < 350; i++) {
        q.fillStyle = i % 2 ? '#3b7055' : '#779460'
        q.fillRect(
          (((i * 733 - (g.center(g.d) + g.u) * scale) % w) + w) % w,
          (((i * i * 33 + g.d * scale) % h) + h) % h,
          4,
          5,
        )
      }
      for (const [width, color] of [
        [g.wide * 2 + 1.1, '#e8d79d'],
        [g.wide * 2, '#40494e'],
        [0.13, 'white'],
      ]) {
        q.beginPath()
        q.lineWidth = scale * width
        q.strokeStyle = color
        q.setLineDash(width < 1 ? [12, 16] : [])
        q.lineDashOffset = g.d * scale
        for (let i = -100; i < 110; i++) {
          let d = g.d + i
          q.lineTo(X(d), Y(d))
        }
        q.stroke()
      }
      q.setLineDash([])
      for (const v of [...match.cars, { name: nick, car: g }]) {
        const a = v.car,
          x = X(a.d) + a.u * scale,
          y = Y(a.d)
        q.save()
        q.translate(x, y)
        q.rotate(a.yaw)
        q.fillStyle = '#121b22'
        q.fillRect(-12, -15, 24, 30)
        q.fillStyle = a === g ? '#f54334' : '#ffc447'
        q.fillRect(-10, -19, 20, 38)
        q.fillStyle = '#243f4d'
        q.fillRect(-9, -11, 18, 8)
        q.fillRect(-9, 9, 18, 5)
        q.restore()
        label(v.name, x, y - 24)
      }
      label(
        round(g.v * 3.6) +
          ' км/ч · ' +
          (race ? g.place + ' место · ' + round(g.d) + ' / 12 000 м' : 'Свободная езда'),
        cx,
        32,
      )
      label(
        g.time < g.until
          ? g.note
          : race
            ? 'До ворот ' + max(0, round(g.next - g.d)) + ' м'
            : 'До дороги ' + round(Math.abs(g.u)) + ' м',
        cx,
        57,
        '#ffe7a0',
      )
    }
    raf = requestAnimationFrame(paint)
  }
  raf = requestAnimationFrame(paint)
}
