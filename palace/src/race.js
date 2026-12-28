import { convoy } from './convoy.js'
import { crashFX } from './crumple.js'
import { optics } from './optics.js'
import * as T from 'three'
import { Drive, clamp, STEP, FINISH } from './road.js'
import { motor } from './motor.js'
import { valley } from './valley.js'
import { canvas } from './weather.js'
import { design } from './drive-ui.js'
const { abs, max, min, sin, cos, exp, atan } = Math
function visual(g, gl, network) {
  const fx = optics(gl),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(57, 1, 0.065, 780),
    world = valley(scene, g),
    r = g.r
  const shadow = canvas(128, 128, (c) => {
    let f = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    f.addColorStop(0, '#000')
    f.addColorStop(0.51, '#000c')
    f.addColorStop(1, '#0000')
    c.fillStyle = f
    c.fillRect(0, 0, 128, 128)
  })
  const sh = new T.MeshBasicMaterial({ transparent: true, map: shadow, depthWrite: false }),
    plane = new T.PlaneGeometry(1, 1)
  const red = new T.SpriteMaterial({
    color: 0xff1905,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  red.map = canvas(96, 96, (c) => {
    let a = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (let [x, v] of [
      [0, 1],
      [0.13, 0.84],
      [0.32, 0.23],
      [1, 0],
    ])
      a.addColorStop(x, 'rgba(255,255,255,' + v + ')')
    c.fillStyle = a
    c.fillRect(0, 0, 96, 96)
  })
  const brakeLight = red.clone()
  const white = red.clone()
  white.color.set(0xffde8c)
  const plate = canvas(256, 64, (c) => {
    c.fillStyle = '#fffcdf'
    c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#17212a'
    c.font = '900 47px sans-serif'
    c.textAlign = 'center'
    c.fillText(r ? '01  RALLY' : 'А 209 КМ', 128, 50)
  })
  const colors = [0x265cd9, 0xff6621, 0xa689cf, 0xdbdede, 0xd71d26, 0x556574, 0x85a5a0, 0xc8651e]
  const cars = [g, ...g.cars].map((a, i) => {
    let m = motor(r, colors[i - 1], i !== 0),
      s = new T.Mesh(plane, sh)
    s.scale.set(3.99, 7.4, 1)
    s.rotation.order = 'YXZ'
    scene.add(m, s)
    let plateMesh = new T.Mesh(plane, new T.MeshBasicMaterial({ map: plate }))
    plateMesh.scale.set(r ? 0.366 : 0.508, r ? 0.102 : 0.122, 1)
    plateMesh.position.set(0, r ? 0.938 : 0.617, r ? 2.324 : 2.026)
    m.add(plateMesh)
    let jets = []
    for (let k of [-1, 1]) {
      const tail = new T.Sprite(a.v < 0 ? white : a === g ? brakeLight : red)
      tail.position.set(k * (r ? 0.72 : 0.57), r ? 0.99 : 0.65, a.v < 0 ? -2.17 : r ? 2.35 : 2.066)
      tail.scale.set(a.v < 0 ? 4.5 : 1.19, a.v < 0 ? 4.5 : 0.84, 1)
      m.add(tail)
      if (g === a && r) {
        let flame = new T.Mesh(
          new T.ConeGeometry(0.087, 1.66, 14),
          new T.MeshBasicMaterial({
            color: 0xffebc4,
            transparent: true,
            opacity: 0.86,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        )
        flame.rotation.x = Math.PI * 0.5
        flame.position.set(k * 0.723, 0.627, 3.179)
        m.add(flame)
        jets.push(flame)
        let jet = new T.Sprite(white)
        jet.position.set(k * 0.72, 0.633, 2.68)
        jet.scale.set(1.25, 0.91, 1)
        jets.push(jet)
        m.add(jet)
      }
    }
    return { m, s, a, jets, f: m.getObjectByName('front'), b: m.getObjectByName('rear') }
  })
  const drops = new T.BufferGeometry(),
    points = new Float32Array(6 * 710)
  drops.setAttribute('position', new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage))
  const rain = new T.LineSegments(
    drops,
    new T.LineBasicMaterial({ transparent: true, opacity: 0.225, color: 0xc2e0ff, depthWrite: false }),
  )
  rain.frustumCulled = false
  scene.add(rain)
  const sprayPos = new Float32Array(3 * 280),
    dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.BufferAttribute(sprayPos, 3).setUsage(T.DynamicDrawUsage))
  const spray = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.214,
      map: red.map,
      color: 0xffd5aa,
      transparent: true,
      opacity: 0.53,
      depthWrite: false,
    }),
  )
  scene.add(spray)
  spray.frustumCulled = false
  let crash = crashFX(scene, cars[0].m, g, red.map),
    wet = r,
    night = false,
    lastAngle = null,
    low = false,
    lastPitch = 0
  function change(n, w) {
    wet = w
    g.wet = w
    night = n
    world.change(n, w)
    red.opacity = n ? 0.98 : 0.74
    white.opacity = n ? 1 : 0.75
  }
  const ghosts = convoy(scene, g, network)
  function draw(menu, t, dt, eco) {
    ghosts(dt, menu, eco)
    let { d, u, v, angle, center, level, height } = g,
      aspect = gl.domElement.clientWidth / gl.domElement.clientHeight
    if (low !== eco) {
      low = eco
    }
    world.update(low)
    for (let { m, s, a, jets, f, b } of cars) {
      m.visible = s.visible =
        !a.done && a.d > d - (r ? 13 : 310) && a.d < d + 334 && abs(a.u - u) < 305 && !(menu && a !== g)
      if (!m.visible) continue
      let x = center(a.d) + a.u,
        y = height(a.u, a.d),
        yaw = a === g ? g.yaw : angle(a.d) + (a.v < 0 ? Math.PI : 0)
      let rise = (f, k) => {
        let D = a.d + f * cos(yaw) - k * sin(yaw)
        return height(x + f * sin(yaw) + k * cos(yaw) - center(D), D)
      }
      let pitch = atan((rise(1.35, 0) - rise(-1.35, 0)) / 2.7),
        tilt = atan((rise(0, 0.94) - rise(0, -0.94)) * 0.532)
      let lean = a === g ? g.accel * 0.0024 + g.vy * 0.011 : 0
      m.position.set(x, y + 0.018 + (a.lift || 0), -a.d)
      m.rotation.set(pitch + lean, -yaw, tilt + (a.steer || 0) * min(0.086, abs(v) * 0.0025), 'YXZ')
      s.position.set(x, y + 0.075, -a.d)
      s.rotation.set(pitch - Math.PI / 2, -yaw, 0, 'YXZ')
      f.rotation.order = 'YXZ'
      f.rotation.y = g === a ? -g.steer * 0.32 : 0
      f.rotation.x -= (dt * a.v) / (r ? 0.522 : 0.305)
      b.rotation.x = f.rotation.x
      f.position.y = (r ? 0.522 : 0.305) + lean * 1.3
      b.position.y = (r ? 0.522 : 0.305) - lean * 1.3
      for (let j of jets) j.visible = !!g.turbo
    }
    brakeLight.opacity = g.accel < -3 ? 1 : night ? 0.82 : 0.53
    crash()
    const base = cars[0].m.position
    let portrait = aspect < 0.79
    let dir = r ? angle(d + 5) + g.slip * 0.68 : g.heading + g.drift * 0.49
    if (lastAngle === null || menu) lastAngle = dir
    lastAngle += Math.atan2(sin(dir - lastAngle), cos(dir - lastAngle)) * (1 - exp(-dt * 8.4))
    lastPitch +=
      ((r ? (level(d + 20) - level(d - 4)) / 24 : clamp(cars[0].m.rotation.x, -0.19, 0.19)) -
        lastPitch) *
      (1 - exp(-dt * 5))
    const A = lastAngle,
      c = cos(A),
      s = sin(A),
      z = portrait ? (r ? 11.87 : 9.02) : r ? 10.12 : 7.57
    const kick = max(0, g.impact - 0.39) * 0.31
    cam.aspect = aspect
    if (menu) {
      let offset = (portrait ? -0.77 : -0.96) + 0.107 * sin(t * 0.34),
        a = A + offset,
        dist = (portrait ? 9.44 : aspect > 1.8 ? 7.43 : 8.61) * (r ? 1.065 : 0.894)
      cam.position.set(base.x - sin(a) * dist, base.y + (portrait ? 2.18 : 1.63), base.z + cos(a) * dist)
      cam.lookAt(
        base.x - (portrait ? 0 : cos(a) * 1.88 * min(1.5, aspect / 1.6)),
        base.y + (portrait ? -1.41 : 0.89),
        base.z - (portrait ? 0 : sin(a) * 1.88 * min(1.5, aspect / 1.6)),
      )
      cam.fov = portrait ? 69 : 40
    } else {
      cam.position.set(
        base.x - s * z + kick * sin(t * 71),
        base.y + (r ? 3.97 : 3.11) - lastPitch * z + kick * cos(t * 89),
        base.z + c * z,
      )
      if (!r) {
        let zoom = z
        for (let o of g.obstacles) {
          let dx = center(o.d) + o.u - base.x,
            dd = o.d - d,
            L = -s * dx - c * dd
          if (L > 1.3 && L < zoom + o.z && abs(dx * c - dd * s) < 0.54 + Math.hypot(o.x, o.z))
            zoom = min(zoom, max(2.6, L - Math.hypot(o.x, o.z) - 0.82))
        }
        cam.position.x = base.x - s * zoom
        cam.position.z = base.z + c * zoom
        cam.position.y = max(
          cam.position.y,
          height(cam.position.x - center(-cam.position.z), -cam.position.z) + 1.33,
        )
      }
      let ahead = 6.3
      cam.lookAt(base.x + s * ahead, base.y + 1.07 + lastPitch * ahead, base.z - c * ahead)
      cam.fov = (portrait ? 72 : 54) + min(10, abs(v) * 0.15) + (g.turbo ? 4 : 0)
    }
    cam.updateProjectionMatrix()
    world.dome.position.copy(cam.position)
    rain.visible = wet
    if (wet) {
      let n = low ? 295 : 710
      for (let j = 0; j < n; j++) {
        let k = j * 6,
          x = cam.position.x + ((j * 379.31) % 36) - 18,
          y = cam.position.y + 8 - ((t * 13.6 + j * 22.33) % 16),
          z = cam.position.z + 17 - ((j * 193.45) % 34)
        points.set([x, y, z, x + 0.084 - 0.53 * s, y - 0.64, z + cos(A) * min(0.92, abs(v) * 0.022)], k)
      }
      drops.setDrawRange(0, n * 2)
      drops.attributes.position.needsUpdate = true
    }
    spray.visible = !menu && abs(v) > 5 && (wet || abs(u) > g.wide || g.turbo)
    if (spray.visible) {
      for (let j = 0; j < 280; j++) {
        let a = cars[j % cars.length].a,
          f = (t * 2.81 + 0.077 * j) % 1,
          side = j % 4 < 2 ? 1 : -1
        let x = (0.78 + f * (0.32 + sin(j) * 0.65)) * side
        let l = 1.53 + f * 3.75,
          phi = a === g ? g.yaw : angle(a.d) + (a.v < 0 ? Math.PI : 0),
          D = a.d - l * cos(phi) - x * sin(phi)
        sprayPos.set(
          [
            center(a.d) + a.u + x * cos(phi) - l * sin(phi),
            height(a.u, a.d) + 0.12 + f * (1.06 + 0.75 * sin(j * 56)),
            a.done ? 12000 : -D,
          ],
          3 * j,
        )
      }
      dust.attributes.position.needsUpdate = true
    }
    fx.draw(scene, cam, g, night, wet, low, menu)
  }
  return {
    change,
    draw,
    world,
    dispose() {
      fx.dispose()
      world.dispose()
      let set = new Set()
      scene.traverse((o) => {
        for (let m of [o.geometry, o.material, o.material?.map]) if (m) set.add(m)
      })
      set.forEach((x) => x.dispose())
      scene.environment = null
    },
  }
}
const format = (s) =>
  Math.floor(s / 60) +
  ':' +
  String(Math.floor(s % 60)).padStart(2, '0') +
  '.' +
  (Math.floor(s * 10) % 10)
export function launchRace(exit, network) {
  if (document.querySelector('#racing')) return
  const match = network?.round
  let lastHit,
    menuFrame = 0,
    root = document.createElement('dialog')
  root.id = 'racing'
  root.innerHTML = design
  document.body.append(root)
  root.showModal()
  let el = (n) => root.querySelector('#' + n),
    keys = {},
    ctrl = new AbortController(),
    bind = (o, n, f) => o.addEventListener(n, f, { signal: ctrl.signal }),
    g,
    view,
    gl,
    mode = 'menu',
    night = false,
    wet = false,
    quality = 0,
    low = matchMedia('(pointer:coarse)').matches,
    sound = true,
    ac,
    osc,
    gain,
    raf,
    last = 0,
    slow = 0,
    stopped = false,
    best
  function close() {
    if (stopped) return
    stopped = true
    cancelAnimationFrame(raf)
    ctrl.abort()
    ac?.close()
    view?.dispose()
    gl?.dispose()
    gl?.forceContextLoss()
    root.close()
    root.remove()
    exit?.()
  }
  function fail(e) {
    console.error(e)
    let a = el('loadingD')
    a.hidden = false
    a.innerHTML =
      '<div>Для гонок нужен WebGL 2. Открой скачанный HTML в Chrome.<p><button>Закрыть</button></p></div>'
    a.querySelector('button').onclick = () => (exit ? close() : location.reload())
  }
  function resize() {
    let w = root.clientWidth,
      h = root.clientHeight
    gl.setPixelRatio(
      min(devicePixelRatio, low ? 1 : 1.65, Math.sqrt((low ? 465000 : 1430000) / max(w * h, 1))),
    )
    gl.setSize(w, h, false)
  }
  function weather() {
    el('nightD').textContent = night ? 'Закат' : 'Ночь'
    el('wetD').textContent = wet ? 'Без дождя' : 'Дождь'
    view.change(night, wet)
  }
  function release() {
    keys = {}
    root.querySelectorAll('.pressed').forEach((b) => b.classList.remove('pressed'))
  }
  function show(m) {
    mode = m
    release()
    if (m !== 'play') network?.publish(null)
    let menu = m === 'menu',
      play = m === 'play'
    for (let n of ['garage', 'gearD']) el(n).hidden = !menu
    el('exitD').hidden = !exit || !menu
    el('returnD').hidden = !exit
    for (let n of ['dash', 'holdD', 'resetD']) el(n).hidden = !play
    el('pauseD').hidden = menu || play
    let settings = m === 'options',
      done = m === 'result'
    el('titleD').textContent = settings ? 'Настройки' : done ? g.place + ' место из 6' : 'Пауза'
    el('badgeD').textContent = g.r ? 'Горный спринт' : 'Свободная езда'
    el('statsD').textContent = settings
      ? 'Стрелки или WASD для езды. Вниз для торможения и заднего хода. Shift для турбо в спринте. R или ↺ для ремонта и возврата. Для всех эффектов выбери «Детали».'
      : (g.r ? format(g.time + g.penalty) + ' · Штраф +' + g.penalty + ' с · ' : '') +
        (g.travel / 1000).toFixed(2) +
        ' км · Столкновений ' +
        g.hits +
        (done ? ' · Лучшее время ' + format(best) : '')
    el('resumeD').textContent = settings ? 'Готово' : done ? 'Ещё заезд' : 'Продолжить'
    el('homeD').hidden = el('retryD').hidden = settings
    el('retryD').hidden = settings || done
    el('soundD').textContent = sound ? 'Звук вкл' : 'Звук выкл'
    el('qualityD').textContent = ['Авто', 'Эконом', 'Детали'][quality]
    last = performance.now()
  }
  function select(r, play = false) {
    if (!g || g.r !== r || g.time || g.d !== 0 || g.penalty) {
      if (g?.r !== r) wet = r
      view?.dispose()
      g = new Drive(r)
      if (match) match.setup(g)
      view = visual(g, gl, network)
      weather()
    }
    el('rideD').classList.toggle('sel', !r)
    el('sportD').classList.toggle('sel', r)
    el('model').innerHTML = r
      ? '<small>Ралли &nbsp; / &nbsp; 02</small>Беркут RX'
      : '<small>Классика &nbsp; / &nbsp; 01</small>ВАЗ-2109'
    el('ignite').textContent = r ? 'Стартовать   →' : 'Выехать   →'
    for (let n of ['boostWord', 'trackBar', 'power']) el(n).hidden = !r
    root.querySelector('[data-hold=boost]').hidden = !r
    show(play ? 'play' : 'menu')
  }
  function engine() {
    if (!sound) return
    try {
      if (!ac) {
        ac = new AudioContext()
        gain = ac.createGain()
        gain.gain.value = 0
        let filter = ac.createBiquadFilter()
        filter.frequency.value = 348
        filter.connect(gain)
        gain.connect(ac.destination)
        osc = ac.createOscillator()
        osc.type = 'sawtooth'
        osc.connect(filter)
        osc.start()
      }
      ac.resume()
    } catch {}
  }
  function pause() {
    if (match) {
      release()
      return
    }
    if (mode === 'play') show('paused')
    else if (mode === 'paused') show('play')
    else if (mode === 'options') show('menu')
    else if (mode === 'result') select(true)
    else if (exit) close()
  }
  function frame(t) {
    if (stopped) return
    try {
      let elapsed = (t - last) / 1000,
        dt = clamp(elapsed, 0, 0.14)
      last = t
      if (gain) {
        gain.gain.setTargetAtTime(
          sound && mode === 'play' ? 0.017 + abs(g.v) * 0.00074 : 0,
          ac.currentTime,
          0.05,
        )
        osc.frequency.setTargetAtTime(
          37 + abs(g.v) * 1.4 + (abs(g.v) % 11) * 4 + (keys.up ? 11 : 0),
          ac.currentTime,
          0.055,
        )
      }
      if (mode === 'play') {
        if (!quality && !low) {
          slow = elapsed > 0.047 ? slow + 1 : max(0, slow - 1)
          if (slow > 14) {
            low = true
            resize()
          }
        }
        let sub = Math.ceil(dt * 100)
        if (match) match.drive(g, dt, keys)
        else for (let i = 0; i < sub; i++) g.step(dt / sub, keys)
        if (g.finish && !match) {
          best = g.finish
          try {
            best = min(best, Number(localStorage.race12) || Infinity)
            localStorage.race12 = best
          } catch {}
          show('result')
        }
        if (g.crash && g.crash !== lastHit && sound && ac) {
          lastHit = g.crash
          let n = ac.createBuffer(1, Math.round(ac.sampleRate * 0.32), ac.sampleRate),
            buf = n.getChannelData(0)
          for (let j = 0; j < buf.length; j++)
            buf[j] = (Math.random() * 2 - 1) * exp((-7 * j) / buf.length)
          let node = ac.createBufferSource(),
            f = ac.createBiquadFilter(),
            vol = ac.createGain()
          node.buffer = n
          f.frequency.value = 620 + g.shock * 680
          vol.gain.value = 0.14 + 0.44 * g.shock
          node.connect(f)
          f.connect(vol)
          vol.connect(ac.destination)
          node.start()
        }
        let speed = Math.round(abs(g.v) * 3.6)
        el('kmh').textContent = (g.v < -0.1 ? 'R ' : '') + speed
        el('juice').style.width = g.boost * 100 + '%'
        el('statusD').innerHTML = g.r
          ? g.place +
            ' / ' +
            (match ? match.r.slots.length - match.r.left.length : 6) +
            '<span>' +
            format(g.time + g.penalty) +
            ' · ' +
            (max(0, g.d) / 1000).toFixed(2) +
            ' км</span>'
          : (abs(g.u) > 50 ? 'За городом' : g.zone(g.d)) +
            '<span>' +
            (g.travel / 1000).toFixed(2) +
            ' км</span>'
        el('distD').style.width = clamp((g.d / FINISH) * 100, 0, 100) + '%'
        el('checkD').textContent =
          (g.next === FINISH ? 'Финиш' : 'Ворота ' + g.next / STEP + ' из 20') +
          ' · ' +
          Math.ceil(max(0, g.next - g.d)) +
          ' м'
        el('wear').hidden = g.damage < 0.01
        el('wear').textContent = 'Кузов  ' + Math.round(100 - g.damage * 100) + '%'
        el('wear').style.color = g.damage > 0.61 ? '#ff9174' : '#fff'
        let side = -Math.sign(g.u),
          diff = side * Math.PI * 0.5 - g.yaw
        let arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
          ((Math.round(diff / (Math.PI / 4)) % 8) + 8) % 8
        ]
        let msg =
          g.damage >= 1
            ? 'Авария · Нажми ↺ для ремонта'
            : g.time < g.until
              ? g.note
              : !g.r && abs(g.u) > g.wide + 1
                ? arrow + '  Шоссе · ' + Math.round(abs(g.u)) + ' м'
                : g.turbo
                  ? 'Турбо'
                  : g.time < 2 && g.r
                    ? 'Проезжай под арками'
                    : ''
        el('hintD').textContent = msg
        el('hintD').hidden = !msg
      }
      if (mode === 'play' || (mode === 'menu' && t - menuFrame > 41) || !el('loadingD').hidden) {
        menuFrame = t
        if (mode === 'play')
          network?.publish({ d: g.d, u: g.u, yaw: g.yaw, v: g.v, lift: g.lift, r: !!g.r })
        view.draw(mode === 'menu', t / 1000, dt, low)
        el('loadingD').hidden = true
      }
      raf = requestAnimationFrame(frame)
    } catch (e) {
      fail(e)
    }
  }
  try {
    gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    gl.toneMapping = T.ACESFilmicToneMapping
    gl.toneMappingExposure = 1.08
    root.prepend(gl.domElement)
    resize()
    bind(window, 'resize', resize)
    select(match?.rally || false, !!match)
    if (match) {
      match.bind(root, close)
      el('holdD').style.display = 'none'
    }
    for (let [id, fn] of Object.entries({
      exitD: close,
      returnD: close,
      nightD() {
        night = !night
        weather()
      },
      wetD() {
        wet = !wet
        weather()
      },
      gearD: () => show('options'),
      rideD: () => select(false),
      sportD: () => select(true),
      ignite() {
        engine()
        show('play')
      },
      holdD: pause,
      resetD: () => g.recover(),
      resumeD() {
        if (mode === 'result') select(g.r, true)
        else pause()
      },
      homeD: () => select(g.r),
      retryD: () => select(g.r, true),
      soundD() {
        sound = !sound
        engine()
        show(mode)
      },
      qualityD() {
        quality = (quality + 1) % 3
        low = quality === 1 || (!quality && matchMedia('(pointer:coarse)').matches)
        slow = 0
        resize()
        show(mode)
      },
    }))
      el(id).onclick = fn
    bind(root, 'cancel', (e) => {
      e.preventDefault()
      pause()
    })
    bind(window, 'blur', () => {
      release()
      if (mode === 'play') pause()
    })
    bind(document, 'visibilitychange', () => {
      if (document.hidden && mode === 'play') pause()
    })
    for (let type of ['keydown', 'keyup'])
      bind(window, type, (e) => {
        let down = type === 'keydown',
          id = {
            KeyW: 'up',
            ArrowUp: 'up',
            KeyS: 'down',
            ArrowDown: 'down',
            KeyD: 'right',
            ArrowRight: 'right',
            KeyA: 'left',
            ArrowLeft: 'left',
            ShiftLeft: 'boost',
            ShiftRight: 'boost',
            Space: 'drift',
          }[e.code]
        e.stopImmediatePropagation()
        if (id && mode === 'play') {
          e.preventDefault()
          keys[id] = down
        }
        if (down && !e.repeat) {
          if (e.code === 'KeyR' && mode === 'play') g.recover()
          if (e.code === 'KeyP') pause()
        }
      })
    for (let button of root.querySelectorAll('[data-hold]')) {
      const k = button.dataset.hold
      bind(button, 'pointerdown', (e) => {
        e.preventDefault()
        button.setPointerCapture(e.pointerId)
        button.classList.add('pressed')
        keys[k] = true
      })
      for (let type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        bind(button, type, () => {
          button.classList.remove('pressed')
          keys[k] = false
        })
    }
    if (typeof RACE_TEST !== 'undefined' && RACE_TEST)
      window.testDrive = () => ({ g, view, gl, mode, low })
    raf = requestAnimationFrame(frame)
  } catch (e) {
    fail(e)
  }
}
