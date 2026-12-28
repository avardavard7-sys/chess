window.place = (i, d, n) => {
  if (panel.open) panel.close()
  if (!playing) start()
  let R = rooms[i]
  level = R.l
  z = level * 8
  x = -R.S * d
  y = R.C * d
  face = pi + R.v
  yaw = -R.v
  pitch = d < 25 ? -0.19 : -0.025
  tip.hidden = true
  wide = false
  setLens()
  R.open = d > 25 ? 1 : 0
  R.want = d > 25
  if (n === 'club') {
    x += R.C * 1.38
    y += R.S * 1.38
  }
  if (n === 'puzzle' || n === 'game') {
    openStand()
    if (n === 'puzzle') content.querySelector(':scope > button').click()
    if (n === 'game') content.querySelector('button').click()
  }
}
window.test = () => {
  start()
  let report = []
  for (let l of [1, 2]) {
    level = l
    z = l * 8
    stair = -1
    x = 22
    y = 0
    for (let j = 0; j <= 1440; j++) {
      let t = (j * pi) / 720,
        a = 22 * cos(t),
        b = 22 * sin(t)
      step(a, b)
      if (hypot(x - a, y - b) > 0.001) throw Error('ring ' + [l, j, x, y])
    }
    for (let [a, b] of columns[l]) {
      step(a, b)
      if (x === a && y === b) throw Error('column')
    }
    report.push(['full ring', l + 1, columns[l].length])
  }
  for (let a of [-13.5, 13.5])
    for (let l of [0, 1]) {
      x = a
      y = -16
      level = l
      stair = -1
      z = l * 8
      for (let i = 0; i < 640; i++) step(x, y + 0.05)
      if (level !== l + 1 || y < 15.9) throw Error('up')
      for (let i = 0; i < 640; i++) step(x, y - 0.05)
      if (level !== l || y > -15.9) throw Error('down')
    }
  for (let [l, a, b] of spots) {
    x = 0
    y = 0
    level = l
    stair = -1
    step(a, b)
    if (x !== a || y !== b) throw Error('coin ' + [l, a, b])
  }
  x = 0
  y = -21.6
  level = 1
  stair = -1
  z = 8
  pitch = 0.1
  face = pi
  yaw = 0
  return [report, 'stairs ok', 'coins ok']
}
const previous = window.test
window.test = () => {
  let ok = previous()
  for (let R of rooms) {
    let { C, S, l, v } = R
    level = l
    stair = -1
    z = 8 * l
    function go(u, d) {
      let a = C * u - S * d,
        b = S * u + C * d
      step(a, b)
      if (hypot(a - x, b - y) > 0.001) throw Error('blocked ' + [R.i, R.name, u, d])
    }

    go(0, 23)
    if (!targetAction()?.door) throw Error('button ' + R.i)
    step(-S * 25.2, C * 25.2)
    if (abs(local(x, y, l).d - 23) > 0.01) throw Error('locked')
    openStand()
    for (let k = 0; k < 9; k++) animateRooms(0, 0.1)
    if (R.open < 0.99) throw Error('open')
    for (let j = 0; j <= 50; j++) go(0, 23 + j * 0.1)

    if (near() !== R) throw Error('near ' + R.i)
    step(-30 * S, 30 * C)
    if (abs(local(x, y, l).d - 28) > 0.001) throw Error('desk')
    if (typeof home === 'function') {
      openStand()
      if (!panel.open || !content.innerText) throw Error('menu')
      if (R.i === 7) {
        let old = purse
        content.querySelector('button').click()
        content.querySelector('button').click()
        if (old - purse !== 650) throw Error('balance')
      } else if (R.name !== 'Магазин') content.querySelector('button').click()
      panel.close()
      if (!playing) start()
    }
    for (let k of [-1, 1]) {
      for (let j = 0; j <= 27; j++) go(k * j * 0.1, 28)
      for (let j = 0; j <= 42; j++) go(k * 2.7, 28 + j * 0.1)
      for (let j = 0; j <= 27; j++) go(k * (27 - j) * 0.1, 32.2)
      for (let j = 0; j <= 27; j++) go(k * j * 0.1, 32.2)
      for (let j = 0; j <= 42; j++) go(k * 2.7, 32.2 - j * 0.1)
      for (let j = 0; j <= 27; j++) go(k * (27 - j) * 0.1, 28)
    }
    for (let j = 0; j <= 119; j++) go(0, 32.2 + j * 0.1)
    animateRooms(0, 0.1)
    if (R.open === 1) throw Error('auto close')
    for (let j = 0; j <= 119; j++) go(0, 44.1 - j * 0.1)
    go(2.7, 32.2)
    go(2.7, 28)
    go(0, 28)
    for (let j = 0; j <= 55; j++) {
      go(0, 28 - j * 0.1)
      animateRooms(0, 0.06)
    }
  }
  window.goRoom = (i, d) => {
    let R = rooms[i]
    level = R.l
    z = level * 8
    x = -R.S * d
    y = R.C * d
    face = pi + R.v
    yaw = -R.v
    pitch = 0.06
    tip.hidden = true
    wide = false
    setLens()
  }
  window.goRoom(0, 27.2)
  return [ok, rooms.length, 'rooms OK']
}
window.gamesTest = () => {
  window.goRoom(2, 27.4)
  openStand()
  const press = (q) => {
    let b = content.querySelector('[aria-label="' + q + '"]')
    if (!b) throw Error('missing ' + q)
    b.click()
  }
  content.querySelector('button').click()
  for (let sq of 'f2 f3 e7 e5 g2 g4 d8 h4'.split(' ')) press(sq)
  if (!content.innerText.includes('Мат.')) throw Error(content.innerText)
  chess('Тренировка')
  press('e2')
  press('e4')
  if (games['Тренировка'].history().length !== 2) throw Error('cpu')
  for (let [i, move] of ['g6 g7', 'd8 h4', 'f3 f7'].entries()) {
    chess('Мат в один ход', i)
    move.split(' ').forEach(press)
    if (!content.innerText.includes('Верно')) throw Error('mate ' + i)
  }
  panel.close()
  window.goRoom(0, 27.24)
  return 'local mate, cpu, puzzles OK'
}
window.routeCheck = () => {
  if (!playing) start()
  let results = []
  for (let i of [0, 13, 15]) {
    const R = rooms[i]
    level = R.l
    stair = -1
    for (let j = 0; j < 21; j++) {
      const [q, d] = stagePoint(j)
      step(q * R.C - d * R.S, q * R.S + d * R.C)
      if (targetAction()?.course !== j) throw Error('walk ' + i + ' ' + j)
      openStand()
      if (!content.querySelector('.numbergrid') || !content.innerText.includes(COURSES[j].title))
        throw Error('course ' + j)
      panel.close()
    }
    results.push(R.name)
  }
  window.place(0, 33.55, 'path')
  pitch = 0.13
  wide = true
  setLens()
  return results
}
window.resumeProbe = (mode) => {
  $('short').click()
  const i = 1,
    k = bank[COURSES[i].theme].findIndex((p) => p[1].length === 4 && p[1].every((m) => m.length === 4)),
    ms = bank[COURSES[i].theme][k][1]
  function play(u) {
    for (let sq of [u.slice(0, 2), u.slice(2)])
      content.querySelector('[aria-label="' + sq + '"]').click()
  }
  if (!mode) {
    exercise(i, k)
    play(ms[1])
    if (pending[i + '-' + k] !== 3) throw Error('First move')
  } else {
    tasks()
    content.querySelector('.academyBanner button').click()
    play(ms[3])
    if (!content.querySelector('.success') || !progress[i].includes(k) || pending[i + '-' + k])
      throw Error('Resume')
  }
  return [k, ms, content.querySelector('.status').innerText]
}
