import * as T from 'three'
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
  terrain,
  channel,
  span,
  surface,
  obstacle,
  bridges,
} from './range.js'
import { fighter } from './falcon.js'
import { optics } from './sky.js'
import { wings } from './wing.js'
import { Sortie, levels } from './sortie.js'
import { exhaust } from './particles.js'
import { chart, display } from './instruments.js'
import { ui } from './air-ui.js'
export function launch(exit, club) {
  if (document.querySelector('#flight')) return
  const root = document.createElement('dialog')
  root.id = 'flight'
  root.innerHTML = ui
  document.body.append(root)
  root.showModal()
  const el = (id) => root.querySelector('#' + id),
    wait = el('aWait')
  let dispose = () => {}
  function fail(e) {
    console.error(e)
    wait.hidden = false
    wait.replaceChildren('Не удалось включить 3D. Открой файл в Chrome с WebGL 2. ')
    let b = document.createElement('button')
    b.textContent = exit ? 'Во дворец' : 'Повторить'
    b.onclick = () => (exit ? close() : location.reload())
    wait.append(b)
  }
  function close() {
    dispose()
    root.close()
    root.remove()
    exit?.()
  }
  root.oncancel = (e) => {
    e.preventDefault()
    if (!wait.hidden && exit) close()
  }
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (root.isConnected)
        try {
          run()
        } catch (e) {
          fail(e)
        }
    }),
  )
  function run() {
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(60, innerWidth / innerHeight, 0.8, 18400)
    const renderer = new T.WebGLRenderer({ powerPreference: 'high-performance', antialias: false })
    const sun = new T.DirectionalLight(0xffdfac, 3.38)
    sun.position.set(-0.965, 0.31, -1)
    scene.add(sun, new T.HemisphereLight(0xcbe4ff, 0x817081, 1.43))
    const rim = new T.DirectionalLight(0xfff4e4, 1.26)
    rim.position.set(0.3, 0.56, 0.42)
    scene.add(rim)
    const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
    let low = touch
    const grid = touch ? 64 : 330
    const ground = terrain(scene, touch),
      plane = fighter(),
      water = new T.Mesh(new T.PlaneGeometry(36200, 36200, grid, grid))
    water.rotation.x = -PI / 2
    scene.add(water, plane)
    const fx = optics(renderer, scene, cam, water, false)

    const p = plane.position
    const formation = wings(root, scene, plane, club)
    function read(key, defaultValue) {
      try {
        return JSON.parse(localStorage.getItem(key)) ?? defaultValue
      } catch {
        return defaultValue
      }
    }
    function write(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value))
      } catch {}
    }
    const clean = (t) =>
      Array.from(
        String(t)
          .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, '')
          .trim(),
      )
        .slice(0, 18)
        .join('') || 'Сокол'
    let personal = clean(read('falcon.pilot', 'Сокол'))
    const nick = () => clean(club?.profile()?.name || personal)
    const recordKey = (i) => 'falcon.best.2.' + i + '.' + nick()
    el('aPilot').hidden = !!club
    if (club)
      el('hangar').querySelector('.copy').textContent =
        'Три миссии против дронов и совместный свободный полёт с игроками комнаты.'
    const motes = exhaust(scene),
      board = document.createElement('canvas'),
      q = board.getContext('2d')
    root.prepend(renderer.domElement, board)
    const abort = new AbortController(),
      listen = (obj, event, fn) => obj.addEventListener(event, fn, { signal: abort.signal })
    const top = el('aTop'),
      hangar = el('hangar'),
      paper = el('briefA').firstElementChild,
      stick = el('stickA')
    let pulses = {},
      keys = {},
      pad = {},
      sx = 0,
      sy = 0,
      pointer = null,
      sim = new Sortie(true),
      mode = 'hangar',
      sound = true,
      ac,
      engine,
      level,
      w,
      h,
      ratio = 1,
      renderH,
      disabled = false,
      last = 0,
      raf = 0,
      anim = 0,
      slow = 0,
      fast = 0,
      dirty = true
    const enemy = plane.clone()
    for (let obj of enemy.children)
      if (obj.material.color.getHex() === 0xec1428) {
        obj.material = obj.material.clone()
        obj.material.color.setHex(0x24334a)
      }
    const match = club?.round
    let bots = [enemy, enemy.clone(), enemy.clone(), enemy.clone()]
    for (let o of bots) {
      o.scale.setScalar(2)
      o.visible = false
      scene.add(o)
    }
    const ammo = new T.Mesh(
      new T.CylinderGeometry(0.42, 0.35, 6, 9).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ color: 0xffb32f }),
    )
    const missiles = Array.from({ length: 16 }, () => {
      let m = ammo.clone()
      scene.add(m)
      m.visible = false
      return m
    })
    const actuate = (mesh, obj) => {
      for (let o of mesh.children) {
        let sign = o.name.endsWith('L') ? -1 : 1
        if (o.name.startsWith('aileron'))
          o.rotation.x = sign * (obj.rollRate || 0) * 0.123 + (obj.bank || 0) * sign * 0.079
        if (o.name.startsWith('rudder')) o.rotation.y = -(obj.bank || 0) * 0.21
        if (o.name.startsWith('tail'))
          o.rotation.x = (obj.pitch || 0) * 0.39 + (obj.pitchRate || 0) * 0.21
      }
    }
    const plumes = plane.children.filter((o) => o.name === 'thrust')
    let px = 1,
      waiting = false
    function size() {
      w = root.clientWidth
      h = root.clientHeight
      px = min(devicePixelRatio, low ? 1.25 : 2)
      board.width = w * px
      board.height = h * px
      q.setTransform(px, 0, 0, px, 0, 0)
      cam.aspect = w / h
      let r = ratio * min(1.5, devicePixelRatio, Math.sqrt((low ? 350000 : 1280000) / (w * h)))
      renderH = Math.round(h * r)
      renderer.setSize(Math.round(w * r), renderH, false)
      fx.resize(Math.round(w * r), renderH, low)
      el('aQuality').textContent = low ? 'Графика · Лёгкая' : 'Графика · Высокая'
      dirty = true
    }
    function audioStart() {
      if (!sound || ac) return
      try {
        ac = new AudioContext()
        let buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
          data = buf.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        let src = ac.createBufferSource()
        src.buffer = buf
        src.loop = true
        engine = ac.createBiquadFilter()
        engine.type = 'lowpass'
        level = ac.createGain()
        level.gain.value = 0
        src.connect(engine).connect(level).connect(ac.destination)
        src.start()
      } catch {
        sound = false
      }
    }
    function cue(f, g, d, v = 0.05) {
      if (!ac || !sound || ac.state === 'closed') return
      let osc = ac.createOscillator(),
        amp = ac.createGain(),
        t = ac.currentTime
      osc.type = 'triangle'
      osc.frequency.value = f
      osc.frequency.exponentialRampToValueAtTime(g, t + d)
      amp.gain.value = v
      amp.gain.exponentialRampToValueAtTime(0.0001, t + d)
      osc.connect(amp).connect(ac.destination)
      osc.start()
      osc.stop(t + d)
    }
    function event(k, a, b) {
      if (k === 'trail') motes.trail(a, b, sim.time)
      if (k === 'flare') {
        motes.burst(a.clone().addScaledVector(sim.dir, -9), sim.time)
        cue(650, 115, 0.42)
      }
      if (k === 'launch') cue(515, 74, 0.49, 0.14)
      if (k === 'incoming') cue(842, 1440, 0.91, 0.097)
      if (k === 'decoy') {
        motes.burst(a, sim.time)
        cue(420, 770, 0.35)
      }
      if (k === 'burst') {
        motes.burst(a, sim.time)
        cue(131, 25, 0.68, 0.26)
      }
    }
    function center() {
      pointer = null
      sx = sy = 0
      stick.firstElementChild.style.transform = 'none'
    }
    function reset() {
      pulses = {}
      keys = {}
      pad = {}
      center()
      root.querySelectorAll('.held').forEach((b) => b.classList.remove('held'))
    }
    function show(view) {
      mode = view
      dirty = true
      reset()
      last = performance.now()
      wait.hidden = true
      top.hidden = !['play', 'hangar'].includes(mode)
      hangar.hidden = mode !== 'hangar'
      el('aExit').hidden = !exit || mode !== 'hangar'
      el('aPause').hidden = mode !== 'play'
      el('aPause').title = 'Пауза и карта'
      el('aSound').textContent = sound ? 'Звук вкл.' : 'Звук выкл.'
      el('briefA').hidden = !top.hidden
      el('controlsA').hidden = mode !== 'play' || !touch
      if (level)
        level.gain.setTargetAtTime(mode === 'play' && sound ? 0.23 : 0, ac.currentTime, 0.08)
    }
    function home() {
      cam.up.set(0, 1, 0)
      show('hangar')
      motes.reset()
      sim = new Sortie(true)
      anim = 0
    }
    function start(free, rank = 0) {
      audioStart()
      ac?.resume()
      sim = new Sortie(free, event, rank, free && club ? club.profile().id - 1 : 0)
      motes.reset()
      show('play')
      if (free && club) {
        formation.update(sim, true)
        waiting = true
      } else waiting = false
    }
    function modal(title, html, buttons) {
      paper.innerHTML =
        '<div class="label">Воздушный бой</div><div class="heading">' + title + '</div>' + html
      let row = document.createElement('div')
      row.className = 'strip'
      paper.append(row)
      for (let [name, fn] of buttons) {
        let b = document.createElement('button')
        if (!row.childElementCount) b.className = 'primary'
        b.textContent = name
        b.onclick = fn
        row.append(b)
      }
      paper.scrollTop = 0
    }
    function missions() {
      show('missions')
      modal('Выбери миссию', '<div id="aRanks"></div>', [['В ангар', home]])
      levels.forEach((l, i) => {
        let b = document.createElement('button')
        b.className = 'briefLevel'
        b.id = 'rank' + i
        let record = read(recordKey(i), null)
        b.innerHTML =
          '<b>0' +
          (i + 1) +
          '</b><strong>' +
          l.title +
          '</strong><small>' +
          l.place +
          ' · ' +
          l.squads.reduce((a, b) => a + b) +
          ' дронов<br>' +
          l.info +
          '</small>'
        if (record && Number.isFinite(record.seconds)) {
          let time = document.createElement('em')
          time.textContent = 'Лучший результат  ·  ' + record.seconds.toFixed(1) + ' с'
          b.append(time)
        }
        b.onclick = () => start(false, i)
        el('aRanks').append(b)
      })
    }
    function nameDialog() {
      show('nick')
      function accept() {
        personal = clean(field.value)
        write('falcon.pilot', personal)
        home()
      }
      modal(
        'Ник пилота',
        '<input aria-label="Ник пилота" id="pilotField" maxlength="18" autocomplete="off"><p>До 18 символов. Ник будет виден над твоим самолётом.</p>',
        [
          ['Сохранить', accept],
          ['Отмена', home],
        ],
      )
      let field = el('pilotField')
      field.value = personal
      field.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault()
          accept()
        }
      }
      field.focus()
      field.select()
    }
    function instructions() {
      let back = mode === 'hangar' ? home : pause
      show('help')
      modal(
        'Управление',
        [
          ['Поворот', touch ? 'Стик влево / вправо' : 'A / D или ← / →'],
          ['Набор / снижение', touch ? 'Стик вверх / вниз' : 'W / S или ↑ / ↓'],
          ['Форсаж / тормоз', touch ? 'Кнопки справа' : 'Shift / Ctrl'],
          ['Пуск ракеты', touch ? 'Пуск' : 'Пробел'],
          ['Увести ракету', touch ? 'Ловушки' : 'F'],
          ['Пауза и карта', touch ? 'Ⅱ' : 'M / Esc'],
        ]
          .map(([a, b]) => '<div class="item">' + a + '<b>' + b + '</b></div>')
          .join('') +
          '<p>Смотри на ромбы. Когда цель станет бирюзовой, запускай ракету. Без захвата она летит прямо. Красная стрелка указывает на дрон вне экрана.</p><p>Отпусти управление для выравнивания. При предупреждении о ракете выпусти ловушки. Избегай скал, воды и моста.</p>',
        [['Понятно', back]],
      )
    }
    function pause() {
      if (match) {
        reset()
        return
      }
      show('pause')
      modal(
        'Карта полёта',
        '<canvas id="aChart"></canvas><div class="item">60 × 60 км<b>Пройдено ' +
          (sim.distance / 1000).toFixed(1) +
          ' км</b></div><p>Золотая стрелка — твой курс. Красные точки — дроны. Светлые линии — мосты.</p>',
        [
          ['Продолжить', () => show('play')],
          ['Управление', instructions],
          ['Заново', () => start(sim.free, sim.rank)],
          ['В ангар', home],
          ...(exit ? [['Во дворец', close]] : []),
        ],
      )
      let others = sim.free && club ? club.pilots() : []
      chart(el('aChart').getContext('2d'), sim, others)
      if (sim.free && club) {
        let txt = document.createElement('p')
        txt.textContent = others.length
          ? 'В воздухе · ' + others.map((u) => u.name).join(', ')
          : 'Для совместного полёта выберите «Свободный полёт» в одной комнате дворца.'
        paper.querySelector('.strip').before(txt)
        if (club.second) {
          let b = document.createElement('button')
          b.textContent = 'Открыть вторую вкладку'
          b.onclick = () => {
            if (!club.second()) txt.textContent = 'Браузер заблокировал вторую вкладку'
          }
          paper.querySelector('.strip').append(b)
        }
      }
    }
    function end() {
      show('end')
      let win = sim.result === 'Победа',
        next = win && sim.rank + 1 < levels.length
      let personalBest = win && sim.time < (read(recordKey(sim.rank), null)?.seconds ?? Infinity)
      if (personalBest) write(recordKey(sim.rank), { seconds: sim.time })
      let score = sim.free
        ? 'Свободный полёт'
        : sim.level.title +
          ' · Цели ' +
          sim.score +
          ' / ' +
          sim.total +
          '<br>Попадания ' +
          sim.kills +
          ' · Пуски ' +
          sim.shots
      modal(
        sim.result,
        '<p>' +
          score +
          '<br>' +
          sim.time.toFixed(1) +
          ' с · ' +
          (sim.distance / 1000).toFixed(1) +
          ' км</p>' +
          (personalBest ? '<p>Новый личный рекорд</p>' : ''),
        [
          ...(next ? [['Следующая миссия', () => start(false, sim.rank + 1)]] : []),
          ['Ещё раз', () => start(sim.free, sim.rank)],
          ['В ангар', home],
          ...(exit ? [['Во дворец', close]] : []),
        ],
      )
    }
    function toggle() {
      if (mode === 'play') pause()
      else if (mode === 'pause') show('play')
      else if (mode === 'help') paper.querySelector('button').click()
      else if (['end', 'nick', 'missions'].includes(mode)) home()
      else if (exit) close()
    }
    el('aSound').onclick = () => {
      sound = !sound
      if (sound) {
        audioStart()
        ac?.resume()
      }
      show(mode)
    }
    el('aQuality').onclick = () => {
      low = !low
      ratio = 1
      size()
    }
    el('aExit').onclick = close
    el('aHelp').onclick = instructions
    el('aPause').onclick = pause
    el('aPilot').onclick = nameDialog
    el('aPlay').onclick = missions
    el('aFree').onclick = () => start(true)
    root.oncancel = (e) => {
      e.preventDefault()
      toggle()
    }
    function steer(e) {
      if (pointer !== e.pointerId) return
      let r = stick.getBoundingClientRect(),
        dx = e.clientX - r.left - r.width / 2,
        dy = e.clientY - r.top - r.height / 2,
        z = max(r.width * 0.32, hypot(dx, dy))
      sx = dx / z
      sy = -dy / z
      stick.firstElementChild.style.transform =
        'translate(' + sx * r.width * 0.29 + 'px,' + -sy * r.width * 0.29 + 'px)'
    }
    stick.onpointerdown = (e) => {
      pointer = e.pointerId
      stick.setPointerCapture(pointer)
      steer(e)
    }
    stick.onpointermove = steer
    stick.onlostpointercapture = (e) => {
      if (pointer === e.pointerId) center()
    }
    for (let [name, k] of [
      ['Fire', 'fire'],
      ['Boost', 'boost'],
      ['Flares', 'flare'],
      ['Slow', 'brake'],
    ]) {
      let b = el('a' + name)
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId)
        pad[k] = 1
        pulses[k] = 1
        b.classList.add('held')
      }
      b.onlostpointercapture = () => {
        pad[k] = 0
        b.classList.remove('held')
      }
    }
    listen(window, 'keydown', (e) => {
      if (mode !== 'play' && mode !== 'pause') return
      if (e.code === 'KeyM' || e.code === 'KeyP') {
        e.preventDefault()
        if (!e.repeat) toggle()
        return
      }
      if (mode !== 'play') return
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
      keys[e.code] = 1
      if (e.code === 'Space') pulses.fire = true
      if (e.code === 'KeyF') pulses.flare = true
    })
    listen(window, 'keyup', (e) => {
      keys[e.code] = 0
    })
    listen(window, 'blur', () => {
      if (mode === 'play') pause()
    })
    listen(document, 'visibilitychange', () => {
      if (document.hidden && mode === 'play') pause()
    })
    listen(window, 'resize', size)
    function input() {
      let k = (...ks) => +ks.some((code) => keys[code])
      return {
        x: sx + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'),
        y: sy + k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'),
        boost: pad.boost || k('ShiftLeft', 'ShiftRight'),
        brake: pad.brake || k('ControlLeft', 'ControlRight'),
        fire: pulses.fire || pad.fire || keys.Space,
        flare: pulses.flare || pad.flare || keys.KeyF,
      }
    }
    function draw() {
      let menu =
          ['hangar', 'missions', 'nick'].includes(mode) || (mode === 'help' && sim.time === 0),
        vert = w / h < 1
      q.clearRect(0, 0, w, h)
      let f = sat((sim.speed - 128) / 196),
        z = sim.time
      if (
        waiting &&
        mode === 'play' &&
        sim.time < 2.8 &&
        club.pilots().length &&
        (club.pilots()[0].id < club.profile().id || club.pilots()[0].air.speed > 245)
      ) {
        const other = club.pilots()[0].air,
          side = club.profile().id % 2 === 0 ? -1 : 1
        const look = new V(-sin(other.yaw), 0, -cos(other.yaw))
        const join = new V().copy(other).addScaledVector(look, -185)
        join.addScaledVector(new V(cos(other.yaw), 0, -sin(other.yaw)), side * 42)
        join.y += 32
        if (
          join.y > surface(join.x, join.z) + 130 &&
          join.y < 5800 &&
          !obstacle(join) &&
          max(abs(join.x), abs(join.z)) < 27000
        ) {
          sim.p.copy(join)
          sim.yaw = other.yaw
          sim.dir.copy(look)
        }
        waiting = false
      }
      if (menu) {
        p.set(-1860, 345, -2120)
        plane.rotation.set(0.02, 0.71, -0.36, 'YXZ')
        cam.position.set(-1856, 355, -2099)
        cam.lookAt(vert ? -1863 : -1870, vert ? 339 : 349, -2120)
        cam.fov = vert ? min(105, 72 / Math.pow(w / h, 0.41)) : max(57, 72 - (11 * w) / h)
        f = 0.76
      } else {
        p.copy(sim.p)
        actuate(plane, sim)
        plane.rotation.set(sim.pitch + sim.alpha, sim.yaw, sim.bank, 'YXZ')
        let r = vert ? min(54, 23 / cam.aspect) : 26,
          up = new V(0, 1, 0)
            .applyAxisAngle(new V(1, 0, 0), sim.pitch)
            .applyAxisAngle(new V(0, 1, 0), sim.yaw)
        cam.position
          .copy(p)
          .addScaledVector(sim.dir, -r)
          .addScaledVector(up, r * 0.305)
        cam.up.set(0, 1, 0)
        cam.lookAt(p.clone().addScaledVector(up, r * (vert ? 0.124 : 0.165)))
        cam.rotateZ(sim.bank * 0.146)
        cam.fov = 55 + f * 13
        cam.rotateX(
          0.00094 * sin(sim.time * 41) * min(4, sim.load) + 0.003 * sin(sim.time * 68) * sim.buffet,
        )
        if (level) engine.frequency.value = 305 + f * 569
      }
      cam.updateProjectionMatrix()
      for (let m of plumes) {
        let v = (2 + f * 6.4) * (0.95 + 0.046 * sin(z * 81))
        m.scale.y = v
        m.position.z = 6.1 + 0.29 * v
      }
      ground(p)
      water.position.set(Math.round(p.x / 110) * 110, 0, Math.round(p.z / 110) * 110)
      bots.forEach((m, i) => {
        let b = sim.bots[i]
        m.visible = !!b && !menu
        if (!m.visible) return
        actuate(m, b)
        m.position.copy(b.p)
        m.rotation.set(b.pitch, b.yaw, b.bank, 'YXZ')
        for (let o of m.children)
          if (o.name === 'thrust') {
            o.scale.y = 7
            o.position.z = 8.5
          }
      })
      missiles.forEach((m, i) => {
        let b = sim.rockets[i]
        m.visible = !!b && !menu
        if (m.visible) {
          m.position.copy(b.p)
          m.lookAt(b.d.clone().add(b.p))
        }
      })
      if (mode === 'play' && sim.load > 3.4 && sim.speed > 165) {
        for (const side of [-1, 1])
          motes.vortex(
            new V(7.28 * side, -0.09, 3.31).applyQuaternion(plane.quaternion).add(p),
            sim.dir,
            z,
            min(7, sim.load),
          )
      }
      formation.update(sim, sim.free && mode === 'play')
      motes.update(z, renderH)
      fx.render(z, menu ? 0 : f, menu ? 0 : sim.bank, sim.flash)
      if (mode === 'play') {
        display(q, sim, cam, w, h, touch)
        const fire = sim.cd ? sim.cd.toFixed(1) : sim.lock ? 'Цель!' : 'Пуск'
        const flare = sim.ecm ? 'Жди ' + Math.ceil(sim.ecm) + ' с' : 'Ловушки'
        if (el('aFire').textContent !== fire) el('aFire').textContent = fire
        if (el('aFlares').textContent !== flare) el('aFlares').textContent = flare
      }
      formation.draw(mode, nick(), cam, w, h)
    }
    const stats = document.createElement('span')
    stats.className = 'airStats'
    stats.hidden = true
    root.append(stats)
    let fpsStart = performance.now(),
      frames = 0
    function loop(now) {
      if (disabled) return
      try {
        let dt = max(0, (now - last) * 0.001)
        last = now
        if (mode === 'play') {
          // Adjust the capped render target, keeping the control layer sharp.
          slow = dt > 0.037 ? slow + 1 : max(0, slow - 1)
          fast = dt < 0.023 ? fast + 1 : 0
          if ((slow >= 9 && ratio > 0.56) || (fast >= 150 && ratio < 1)) {
            ratio = slow >= 9 ? max(0.56, ratio * 0.82) : min(1, ratio + 0.08)
            size()
            slow = fast = 0
          }
          let a = input(),
            remain = min(0.12, dt)
          if (remain > 0) pulses = {}
          if (match) match.fly(sim, remain, a, event)
          else
            while (remain > 0) {
              let d = min(1 / 60, remain)
              sim.step(d, a)
              remain -= d
            }
          if (sim.result) end()
          dirty = true
        }
        if (dirty) {
          dirty = false
          draw()
          frames++
        }
        if (now - fpsStart >= 1000) {
          stats.hidden = !document.body.classList.contains('showAirFPS') || mode !== 'play'
          if (!stats.hidden)
            stats.textContent = Math.round((1000 * frames) / (now - fpsStart)) + ' FPS'
          fpsStart = now
          frames = 0
        }
        raf = requestAnimationFrame(loop)
      } catch (e) {
        fail(e)
      }
    }
    dispose = () => {
      disabled = true
      cancelAnimationFrame(raf)
      abort.abort()
      ac?.close()
      formation.dispose()
      fx.dispose()
      let unique = new Set()
      scene.traverse((o) => {
        for (let v of [o.geometry, o.material?.map, o.material]) if (v) unique.add(v)
      })
      unique.forEach((v) => v.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
    }
    if (typeof AIR_TEST !== 'undefined' && AIR_TEST)
      window.fly = {
        get sim() {
          return sim
        },
        get mode() {
          return mode
        },
        start,
        draw,
        pause,
        close,
      }
    size()
    home()
    if (match) {
      sim = new Sortie(true, event)
      show('play')
      el('aPause').style.display = 'none'
      el('aHelp').style.display = 'none'
      match.bind(root, close)
    }
    loop(performance.now())
  }
}
