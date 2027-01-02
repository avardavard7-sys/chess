import { оптимизироватьПакеты, периодКадра, пакетыИгроков } from './производительность.js'
import { крайАтриума, галереи } from './галерея.js'
import {
  глубина, переход, конец, ширина, план, границы, расставить, экспонаты,
  осьСтола, стол1, стол2, путьСдвиг, путьМасштаб,
} from './пространство.js'
import { угол as angle, джойстик, движение, автокамера } from './управление.js'
import { titles, loadElves } from './elves.js'
import { создатЖителей, шагЖителей } from './жители.js'
import { защититЭкран, слабоеУстройство, качество } from './экран.js'
import { создатВедущего, оснастит, поза, применит } from './ведущий.js'
import { хозяин, репликаЭкрана, настрой, обУровне, ТРЕНЕРЫ, именаХозяев } from './хозяева.js'
import {
  сводка,
  следущая,
  темыОткрыты,
  исход,
  правило,
  тропа,
  высотаКурса,
  подъемПути,
} from './путь.js'
import { создатУбранство, создатТропу, нарисоватДоску, создатДвер } from './убранство.js'
import { НЕТ_ДОСТУПА, кнопкаПокупки, местаВитрины, ближнееМесто } from './лавка.js'
import { когда } from './турниры.js'
import { исходПартии, словаНаграды } from './награды.js'
import { макетЭкспресса } from './экспресс.js'
import { skin, logo, portraits, loadWorld } from './assets.js'
import { compactHall, liteGame } from './compact.js'
import { launchRace } from './race.js'
import { motor } from './motor.js'
let sharedCar = null
import { games as newGames, modes } from './games.js'
function garage() {
  arc.choose('race')
}
function soloDrive(m = 'race', спутник = '') {
  if (r.draw) return liteGame(null, m, me()?.name, unlock, спутник)
  launchRace(
    () => {
      sharedCar = null
      if (panel.open) panel.close()
      unlock()
    },
    net.online
      ? {
          publish: (d) => (sharedCar = d),
          drivers: () => state?.users.filter((p) => p.id !== state.me && p.car && p.online) || [],
        }
      : null,
  )
}
import { launch as launchFlight } from './flight.js'
import { fighter as airModel } from './falcon.js'
let sharedFlight = null
function sortie() {
  if (net.online) arc.choose('air')
  else soloFlight()
}
async function soloFlight(спутник = '') {
  if (r.draw) return liteGame(null, 'air', me()?.name, unlock, спутник)
  if (!state) await connect()
  if (!me()) {
    alertUser('Не удалось получить ник. Попробуй ещё раз.')
    return
  }
  let club = {
    profile: () => me(),
    publish: (a) => {
      if (sharedFlight && !a) send({ air: null }, true)
      sharedFlight = a
    },
    pilots: () => state.users.filter((p) => p.id !== state.me && p.air && p.online),
    second: net.child || net.online ? null : () => net.second(),
  }
  launchFlight(() => {
    if (panel.open) panel.close()
    unlock()
  }, club)
}
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  { sin, cos, hypot, abs, min, max } = Math,
  V = T.Vector3
const menu = $('menu'),
  hud = $('hud'),
  enter = $('enter'),
  tip = $('tip'),
  stick = $('stick'),
  cards = $('cards')
let chosen = 0,
  playing = false
const roster = document.createElement('div')
roster.id = 'roster'
cards.before(roster)
function showRoster(set) {
  Array.from(cards.children).forEach((btn, i) => (btn.hidden = Math.floor(i / 6) !== set))
  Array.from(roster.children).forEach((btn, i) =>
    btn.setAttribute('aria-pressed', String(i === set)),
  )
}
for (const name of ['Школа', 'Эльфы']) {
  const btn = document.createElement('button')
  btn.textContent = name
  btn.onclick = () => choose(name === 'Школа' ? 0 : 6)
  roster.append(btn)
}
let elvesReady = false
function choose(j) {
  if (j >= 6 && !elvesReady) j = 0
  showRoster(Math.floor(j / 6))
  chosen = j
  ;[...cards.children].forEach((e, i) => e.setAttribute('aria-pressed', j === i))
  $('icon').src = portraits[j]
}
portraits.forEach((p, i) => {
  let b = document.createElement('button')
  b.innerHTML = '<img alt="Персонаж ' + (i + 1) + '" src="' + p + '">'
  if (i >= 6) {
    b.title = titles[i - 6]
    b.setAttribute('aria-label', titles[i - 6])
  }
  b.onclick = () => choose(i)
  cards.append(b)
})
choose(0)
const extraChars = [],
  extraLimbs = []
const models = loadElves(extraChars, extraLimbs).then(
  () => true,
  () => false,
)
const [data, art, bank] = await loadWorld()
enter.textContent = 'Загружаем персонажей…'
const s = new T.Scene(),
  r = (() => {
    try {
      return new T.WebGLRenderer({
        antialias: !слабоеУстройство,
        powerPreference: 'default',
      })
    } catch {
      return compactHall()
    }
  })(),
  c = new T.PerspectiveCamera(58, 1, 0.05, 105)
c.up.set(0, 0, 1)
r.toneMapping = T.ACESFilmicToneMapping
r.toneMappingExposure = 1.05
document.body.append(r.domElement)
let idle = false,
  small,
  wide = true
const lens = $('lens')
function setLens() {
  c.zoom = playing && wide ? 0.5 : 1
  c.updateProjectionMatrix()
  lens.textContent = wide ? '0,5×' : '1×'
  lens.setAttribute('aria-pressed', wide)
}
lens.onclick = () => {
  wide = !wide
  setLens()
}

onresize = () => {
  idle = false
  small = innerWidth < 780 || innerHeight < 490
  r.setPixelRatio(
    min(1.45, devicePixelRatio, Math.sqrt(1650000 / (innerWidth * innerHeight))) * качество.доля,
  )
  r.setSize(innerWidth, innerHeight)
  c.aspect = innerWidth / innerHeight
  c.fov = c.aspect < 1 ? 74 : 56
  c.updateProjectionMatrix()
}
onresize()
защититЭкран()
const col = (hex) => new T.Color(hex),
  tex = async (src) => {
    let m = await new T.TextureLoader().loadAsync(src)
    m.colorSpace = T.SRGBColorSpace
    m.anisotropy = 4
    return m
  }
let [atlas, badge] = await Promise.all([tex(skin), tex(logo)])
s.background = col(0xa5d9ff)
s.fog = new T.FogExp2(0xffeed5, 0.007)
let sky = new T.HemisphereLight(0xfff8ee, 0xf5d3b9, 1.65)
sky.position.set(0, 0, 10)
s.add(sky)
let sun = new T.DirectionalLight(0xfff4dc, 2.15)
sun.position.set(10, -11, 23)
s.add(sun)
let env = document.createElement('canvas')
env.width = 512
env.height = 256
let ctx = env.getContext('2d'),
  grad = ctx.createLinearGradient(0, 0, 0, 256)
for (let [i, k] of [
  [0, '#659ad1'],
  [0.32, '#fbe5c3'],
  [0.47, '#513d34'],
  [0.52, '#2b2120'],
  [0.7, '#ffdfba'],
  [1, '#7894b4'],
])
  grad.addColorStop(i, k)
ctx.fillStyle = grad
ctx.fillRect(0, 0, 512, 256)
ctx.fillStyle = '#fff1c9'
for (let i = 0; i < 16; i++) ctx.fillRect(i * 32, 64, 7, 123)
s.environment = new T.CanvasTexture(env)
s.environment.mapping = T.EquirectangularReflectionMapping
s.environment.colorSpace = T.SRGBColorSpace
s.environmentIntensity = 0.53
const materials = {}
for (let [k, [rgb, m, h]] of Object.entries(data.materials)) {
  let mat = new T.MeshStandardMaterial({ color: new T.Color(...rgb), metalness: m, roughness: h })
  if (k === 'Стекло') {
    mat.transparent = true
    mat.opacity = 0.17
    mat.depthWrite = false
    mat.color.set(0x9ccacc)
  }
  if (k === 'Подсветка' || k === 'Шрифт' || k === 'Пиксели')
    mat.emissive.copy(mat.color).multiplyScalar(1.5)
  if (k === 'Герои') {
    mat.map = atlas
    mat.color.setScalar(0.92)
    mat.side = T.DoubleSide
  }
  if (k === 'Логотип') mat = new T.MeshBasicMaterial({ map: badge, toneMapped: false })
  materials[k] = mat
}
let geo = {}
for (let [k, [ps, ix, uv]] of Object.entries(data.mesh)) {
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
  g.setIndex(ix)
  if (uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  geo[k] = g
}
const chars = Array.from({ length: 6 }, () => new T.Group()),
  rotor = new T.Group()
s.add(rotor)
for (const key of ['Травертин', 'Орех', 'Оникс', 'Кожа', 'Латунь']) {
  materials[key].onBeforeCompile = (h) => {
    h.vertexShader =
      'varying vec3 wp;\n' +
      h.vertexShader.replace(
        '#include <project_vertex>',
        `
 #ifdef USE_INSTANCING
 wp=(instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 wp=(modelMatrix*vec4(transformed,1.)).xyz;
 #endif
 #include <project_vertex>`,
      )
    h.fragmentShader =
      'varying vec3 wp;\n' +
      h.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 float radius=length(wp.xy),ht=mod(wp.z,8.);
 float light=smoothstep(24.,30.,radius)*(.35+.65*pow(abs(sin(atan(wp.y,wp.x)*8.)),3.));
 outgoingLight*=.76+.24*smoothstep(0.,.6,ht);
 outgoingLight+=diffuseColor.rgb*vec3(1.,.63,.31)*(light+.33*exp(-abs(ht-7.53)*3.));
 #include <opaque_fragment>`,
      )
  }
}
const columns = [[], [], []]
function pillar(a, b, l, r) {
  if (l === 0) return hypot(hypot(a, b) - 22, (22 * sin(Math.atan2(a, b) * 8)) / 8) < r
  return columns[l].some(([x, y]) => hypot(a - x, b - y) < r)
}
const rooms = data.text
  .filter((_, i) => i % 16 < 8)
  .map(([name, x, y, z], i) => {
    let v = (((i % 8) + 0.25) * pi) / 4
    return { name, v, l: Math.floor(z / 8), C: cos(v), S: sin(v), blocks: [], i }
  })
rooms[16].name = 'Гонки'
rooms[17].name = 'Воздушный бой'
for (let R of rooms.slice(18)) R.name = 'Галерея ' + (R.i - 17)
rooms[18].name = 'Забег'
function local(a, b, l) {
  let i = (Math.floor((Math.atan2(-a, b) * 4) / pi + 0.25) + 8) % 8,
    R = rooms[l * 8 + i]
  return { R, u: a * R.C + b * R.S, d: b * R.C - a * R.S }
}
function barrier(a, b, cam = false, h = 1) {
  if (hypot(a, b) < 24) return false
  let { R, u, d } = local(a, b, level),
    w = cam ? 0.18 : 0.41
  if (d < 24.65 - w) return false
  if (d < 25.62 + w && (abs(u) + w > R.open * 4.06 || (cam && h > 4.83))) return true
  if (abs(u) + w > ширина(d - w) || d > конец - w || (cam && h > 5.63)) return true
  if (cam && R.mode === 'shop' && h < 3.42 && hypot(u, d - 30) < 1.16) return true
  if (cam && R.jet && h < 4.3 && hypot(u, d - 30.15) < 1.62) return true
  return R.blocks.some(
    ([x, y, X, Y, H]) =>
      (!cam || h < H + w) && hypot(max(0, abs(u - x) - X), max(0, abs(d - y) - Y)) < w,
  )
}

const ободы = галереи(geo, data.items)
let groups = new Map(),
  trees = [],
  limbs = [],
  crowns = []
for (let [key, n, mat, ar, g] of data.items) {
  let a = new T.Matrix4().set(...ar),
    mesh = n === 'rim' && ar[11] < 20 ? ободы.get(key) : geo[key],
    material = materials[mat]
  if (g === 'Га' && art.remove.includes(n)) continue
  if (/^level(8|16)pillar/.test(n)) {
    mesh.computeBoundingBox()
    const center = mesh.boundingBox.getCenter(new V()).applyMatrix4(a)
    columns[Math.floor(center.z / 8)].push([center.x, center.y])
  }
  if (n === 'tile') continue
  if (n === 'urn') trees.push([ar[3], ar[7], ar[11]])
  if (g === '03') {
    let j = Number(n.slice(0, 2)) - 1,
      o = new T.Mesh(mesh, material)
    o.applyMatrix4(a)
    let leg = n.includes('Нога')
    if (leg || n.includes('Рука')) {
      let hinge = new T.Group()
      hinge.position.z = leg ? 2.05 : 3.33
      o.position.z -= hinge.position.z
      hinge.add(o)
      chars[j].add(hinge)
      limbs.push([hinge, (n.endsWith('L') ? 1 : -1) * (leg ? 1 : -1)])
    } else chars[j].add(o)
    continue
  }
  if (g === '01') {
    let o = new T.Mesh(mesh, material)
    o.applyMatrix4(a)
    rotor.add(o)
    continue
  }
  if (n === 'crown') crowns.push(a)
  let id = key + '-' + mat + (mesh === geo[key] ? '' : '-галерея')
  if (!groups.has(id)) groups.set(id, { mesh, material, arr: [] })
  groups.get(id).arr.push(a)
}
let shadowCanvas = document.createElement('canvas')
shadowCanvas.width = shadowCanvas.height = 128
let pen = shadowCanvas.getContext('2d'),
  soft = pen.createRadialGradient(64, 64, 3, 64, 64, 64)
soft.addColorStop(0, '#301504b0')
soft.addColorStop(0.4, '#321a0660')
soft.addColorStop(1, '#30150400')
pen.fillStyle = soft
pen.fillRect(0, 0, 128, 128)
let contact = new T.Mesh(
  new T.PlaneGeometry(1.9, 1.32),
  new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  }),
)
s.add(contact)
const atelierMeshes = {},
  palette = art.pal.map((h) => new T.Color('#' + h))
const solid = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.41,
  metalness: 0.19,
})
solid.onBeforeCompile = (h) => {
  h.vertexShader =
    'varying vec3 roomP;\n' +
    h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroomP=position;')
  h.fragmentShader =
    'varying vec3 roomP;\n' +
    h.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 p=roomP;
 float edge=min(abs(abs(p.x)-(p.y<${переход.toFixed(3)}?9.1:15.3)),abs(p.y-${(конец + 0.6).toFixed(3)}));
 float bands=pow(max(0.,cos(1.92*p.y+.61*p.x-.38*p.z)),3.);
 if(p.y>25.6 && p.z<5.91){
  float ao=.53+.47*smoothstep(0.,.57,p.z);
  float wood=sin(p.x*230.+p.y*163.+sin(p.z*2.+p.x*24.));
  outgoingLight*=ao*(.95+.05*wood)*(.93+.21*bands);
  outgoingLight+=vec3(.62,.3,.05)*exp(-5.*abs(p.z-4.57))*exp(-edge)*smoothstep(2.5,4.,abs(p.x));
 }
 if(p.z>4.85&&vColor.b>.63)outgoingLight+=vec3(.56,.72,1.);
 if(vColor.r>.96&&vColor.g>.86&&vColor.b>.52) outgoingLight+=vec3(1.8,1.27,.54);
 if(vColor.r>.43&&vColor.g<.72&&vColor.b<.32)outgoingLight+=vec3(.33,.16,.025)*pow(abs(sin(p.x*4.+p.y*.6+p.z*.6)),16.);
 #include <opaque_fragment>`,
    )
}
const marble = solid.clone()
marble.onBeforeCompile = (h) => {
  h.vertexShader =
    'varying vec3 roomP;\n' +
    h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroomP=position;')
  h.fragmentShader =
    'varying vec3 roomP;\n' +
    h.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec2 p=roomP.xy, q=abs(fract(p/1.8)-.5);
 float v=sin(p.x*3.+p.y*2.+sin(p.x*6.)+.4*sin(p.y*7.));
 float shade=(1.-.46*exp(-abs(length(p-vec2(0.,30.)))*.96))*(1.-.36*smoothstep(5.2,9.6,abs(p.x)));
 float shadow=length((abs(vec2(p.x,p.y-${((стол1 + стол2) / 2).toFixed(3)}))-vec2(8.,${((стол2 - стол1) / 2).toFixed(3)}))*vec2(1.,.78));
 shade*=.99-.5*exp(-.73*shadow*shadow);
 shade*=.99-.32*exp(-abs(length(p-vec2(0.,30.))-1.)*2.);
 outgoingLight*=shade*(.94+.042*v-.13*pow(abs(v),18.))*(1.-.24*smoothstep(.49,.5,max(q.x,q.y)));
 vec2 sunGrid=abs(fract(vec2(p.x*.37+p.y*.1,p.y*.48+p.x*.11))-.5);
 float windowlight=1.-smoothstep(.44,.495,max(sunGrid.x,sunGrid.y));
 outgoingLight*=.76+.24*windowlight;
 outgoingLight+=vec3(.49,.39,.22)*windowlight*exp(-.027*p.x*p.x);
 outgoingLight+=vec3(.32,.21,.08)*pow(abs(sin(p.y*1.04+p.x*.17)),15.);
 #include <opaque_fragment>`,
    )
}
const glass = new T.MeshStandardMaterial({
  color: 0x94c6c4,
  transparent: true,
  opacity: 0.17,
  depthWrite: false,
  side: T.DoubleSide,
  roughness: 0.13,
  metalness: 0.5,
})
for (let [key, [verts, idx, colors]] of Object.entries(art.geo)) {
  расставить(key, verts)
  let p = [],
    rgb = [],
    gp = []
  idx.forEach((n, i) => {
    let c = colors[Math.floor(i / 3)],
      t = n * 3
    ;(c === 7 ? gp : p).push(verts[t], verts[t + 1], verts[t + 2])
    if (c !== 7) rgb.push(...palette[c].toArray())
  })
  function geoRoom(points, col) {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  }
  let obj = new T.Mesh(geoRoom(p, rgb), key === 'floor' ? marble : solid)
  if (gp.length) obj.add(new T.Mesh(geoRoom(gp), glass))
  atelierMeshes[key] = obj
}
const words = new Map()
function lettering(parent, label, u, d, z, w, h, turn = 0) {
  if (!words.has(label)) {
    let cv = document.createElement('canvas')
    cv.width = 768
    cv.height = 176
    let q = cv.getContext('2d')
    q.textAlign = 'center'
    q.textBaseline = 'middle'
    q.font = 'bold 124px Georgia, serif'
    q.shadowColor = '#1e1006'
    q.shadowBlur = 7
    q.shadowOffsetY = 4
    let g = q.createLinearGradient(0, 25, 0, 148)
    g.addColorStop(0, '#fff9dd')
    g.addColorStop(0.53, '#ffdf92')
    g.addColorStop(1, '#c88432')
    q.fillStyle = g
    q.fillText(label, 384, 89, 740)
    let map = new T.CanvasTexture(cv)
    map.colorSpace = T.SRGBColorSpace
    words.set(
      label,
      new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }),
    )
  }
  let m = new T.Mesh(new T.PlaneGeometry(w, h), words.get(label))
  m.rotation.order = 'ZXY'
  m.rotation.z = turn
  m.rotation.x = pi / 2
  m.position.set(u, d, z)
  parent.add(m)
  return m
}
const отделкаДверей = [-1, 1].map((сторона) => создатДвер(T, сторона))
function newPart(parent, key) {
  let m = atelierMeshes[key].clone()
  parent.add(m)
  return m
}
for (let R of rooms) {
  let root = new T.Group()
  root.rotation.z = R.v
  root.position.z = R.l * 8
  s.add(root)
  R.back = new T.Mesh(
    new T.PlaneGeometry(8.16, 5),
    new T.MeshBasicMaterial({ color: 0x27473e, side: T.DoubleSide }),
  )
  R.back.rotation.x = pi / 2
  R.back.position.set(0, 25.46, 2.5)
  root.add(R.back)
  R.root = root
  R.mode = R.i > 18 ? 'library' : art.modes[R.i]
  R.open = 0
  R.want = false
  R.items = []
  newPart(root, 'portal')
  R.leaves = [-1, 1].map((a) => newPart(root, 'leaf' + a))
  R.leaves.forEach((створка, и) => створка.add(new T.Mesh(отделкаДверей[и], solid)))
  lettering(root, R.name, 0, 24.685, 5.92, 8.25, 1.6)
  lettering(root, R.i === 17 ? '✈' : R.i === 16 ? '⚑' : '♞', 0, 24.675, 6.72, 2.7, 0.65)
  let hall = (R.hall = new T.Group())
  root.add(hall)
  for (let n of [
    'shell',
    'grove',
    'floor',
    'veranda',
    R.mode,
    R.mode === 'shop' ? 'island' : 'kiosk',
  ]) {
    newPart(hall, n)
    R.blocks.push(...границы(n, art.blocks[n]))
  }
  if (['Обучение', 'Задачи', 'Школа'].includes(R.name)) {
    newPart(hall, 'academy')
    for (let j = 0; j < 21; j++) {
      let n = lettering(hall, String(j + 1), ...план('academy', ...stagePoint(j)), высотаКурса(j) + 0.018, 3.5, 1.2)
      n.rotation.x = 0
    }
  }
  if (R.mode === 'shop') {
    art.merch.forEach(([n, u, d, z], i) => {
      let m = newPart(hall, n)
      m.position.set(...(d > 32 ? план('shop', u, d) : [u, d]), z)
      if (n === 'bag') lettering(m, '♞', 0, -0.372, 0.89, 1.55, 0.54)
      R.items.push(m)
    })
  } else {
    lettering(hall, R.name, 0, 29.86, 1.83, 1.86, 0.54)
    if (R.i === 16) {
      let m = (R.jet = motor(true))
      m.scale.setScalar(0.67)
      m.rotation.order = 'ZXY'
      m.rotation.x = pi / 2
      m.position.set(0, 30.15, 2.72)
      hall.add(m)
    }
    if (R.i === 18) {
      R.jet = макетЭкспресса(T)
      R.jet.position.set(0, 30.15, 2.72)
      hall.add(R.jet)
    }
    if (R.i === 17) {
      let jet = (R.jet = airModel())
      jet.scale.setScalar(0.167)
      jet.rotation.order = 'ZXY'
      jet.rotation.x = pi / 2
      jet.rotation.y = 0.18
      jet.position.set(0, 30.15, 3.21)
      hall.add(jet)
    }
    lettering(hall, R.i === 17 ? '✈' : R.i === 16 ? '⚑' : '♞', 0, 29.85, 2.14, 0.76, 0.25)
    if (['games', 'arena'].includes(R.mode)) {
      for (let k of [-1, 1])
        for (let j = 0; j < 6; j++)
          lettering(
            hall,
            ['♞', '♛', '♜', '♝'][j % 4],
            k * (j < 2 ? 8.88 : 15.26),
            глубина(27.65 + j * 3.21),
            2.75,
            4.5,
            2.16,
            (-k * pi) / 2,
          )
    }
  }
}
const разделыКурсов = COURSE_SECTIONS.map((р) =>
  COURSES.findIndex((к) => к.section === р.id),
).filter((н) => н >= 0)
let версияПути = 0
function состоянияТем() {
  const размеры = COURSES.map((_, i) => amount(i)),
    открыты = темыОткрыты(progress, размеры)
  return COURSES.map((_, i) =>
    !открыты[i]
      ? 'закрыта'
      : сводка(progress[i], размеры[i]).уровни[0].пройден
        ? 'пройдена'
        : progress[i]?.length
          ? 'начата'
          : 'открыта',
  )
}
function подъемВМире(a, b, l) {
  if (hypot(a, b) < 30) return 0
  const o = local(a, b, l)
  return o.R.тропа ? подъемПути(o.u / путьМасштаб, (o.d - путьСдвиг) / путьМасштаб) : 0
}
function табличка(имя) {
  const холст = document.createElement('canvas')
  холст.width = 384
  холст.height = 96
  const п = холст.getContext('2d')
  п.fillStyle = '#103d32'
  п.strokeStyle = '#d4b170'
  п.lineWidth = 5
  п.beginPath()
  п.moveTo(48, 6)
  п.arcTo(378, 6, 378, 90, 42)
  п.arcTo(378, 90, 6, 90, 42)
  п.arcTo(6, 90, 6, 6, 42)
  п.arcTo(6, 6, 378, 6, 42)
  п.closePath()
  п.fill()
  п.stroke()
  п.fillStyle = '#ffe39c'
  п.font = 'bold 50px system-ui, sans-serif'
  п.textAlign = 'center'
  п.textBaseline = 'middle'
  п.fillText(имя, 192, 50, 330)
  const карта = new T.CanvasTexture(холст)
  карта.colorSpace = T.SRGBColorSpace
  const знак = new T.Sprite(
    new T.SpriteMaterial({ map: карта, depthWrite: false, toneMapped: false }),
  )
  знак.scale.set(1.36, 0.34, 1)
  return знак
}
function оживитХозяина(R, pos, now, dt) {
  const х = R.хозяин,
    рядом = pos.R === R ? hypot(pos.u - 3.95, pos.d - 30.72) : 99,
    время = now / 1000
  if (рядом < 5.2 && !х.видел) {
    х.видел = true
    х.машет = время + 2.6
  }
  if (рядом > 8) х.видел = false
  применит(
    х.снасть,
    поза(х.снасть, время < х.машет ? 'привет' : '', 0, время, false),
    1 - Math.exp(-12 * dt),
  )
  const цель = рядом < 7 ? Math.atan2(pos.u - 3.95, 30.72 - pos.d) : -0.5
  х.снасть.тело.rotation.z += angle(цель - х.снасть.тело.rotation.z) * (1 - Math.exp(-5 * dt))
}
function populate(R) {
  const hall = R.hall
  function guest(j, u, d, t, seat = false) {
    let body = chars[j].clone()
    body.position.set(u, d, seat ? 0.056 : 0.042)
    body.rotation.z = t
    body.scale.setScalar(0.367)
    if (seat)
      for (let limb of body.children)
        if (limb.isGroup) limb.rotation.x = limb.position.z < 2.3 ? -0.62 : -0.96
    hall.add(body)
    if (!seat) {
      R.blocks.push([u, d, 0.32, 0.32, 1.9])
      let shadow = contact.clone()
      shadow.position.set(u, d, 0.057)
      hall.add(shadow)
    }
  }
  for (let side of [-1, 1])
    for (let [d, u] of [
      [31.85, 4.57],
      [39.7, 8.15],
      [44.4, 8.15],
    ])
      lettering(hall, '♞', (d > 33 ? u + 4 : u) * side, глубина(d) - 0.15, 5.55, 1.4, 0.55)
  if (R.mode === 'shop') {
    guest(2, -11.95, глубина(37.83), -pi / 2)
    guest(4, 11.4, глубина(36.12), pi / 2)
  }
  if (R.l < 2) {
    const убранство = создатУбранство(T, R.name, R.mode),
      обстановка = new T.Mesh(убранство.геометрия, solid)
    расставить('декор', убранство.геометрия.attributes.position.array)
    hall.add(обстановка)
    R.blocks.push(...границы('декор', убранство.блоки))
    const рисунок =
      R.mode === 'shop' || ['Клуб', 'Онлайн', 'Вдвоём'].includes(R.name)
        ? null
        : нарисоватДоску(R.name)
    if (рисунок) {
      const карта = new T.CanvasTexture(рисунок)
      карта.colorSpace = T.SRGBColorSpace
      карта.anisotropy = 4
      const табло = new T.Mesh(
        new T.PlaneGeometry(8.1, 4.56),
        new T.MeshBasicMaterial({ map: карта, toneMapped: false }),
      )
      табло.rotation.x = pi / 2
      табло.position.set(0, конец - 0.2, 3.4)
      const рама = new T.Mesh(new T.BoxGeometry(8.42, 0.12, 4.88), materials['Орех'])
      рама.position.set(0, конец - 0.12, 3.4)
      hall.add(рама, табло)
      R.табло = { холст: рисунок, карта, спрошено: -1e9 }
    }
  }
  if (R.mode === 'shop') R.витрина = создатВитрину(hall)
  const свой = хозяин(R.name)
  if (свой) {
    const тело = chars[свой.облик].clone(),
      снасть = оснастит(T, тело)
    тело.position.set(3.95, 30.72, 0.042)
    тело.rotation.z = -0.5
    тело.scale.setScalar(0.367)
    hall.add(тело)
    R.blocks.push([3.95, 30.72, 0.32, 0.32, 1.9])
    const тень = contact.clone()
    тень.position.set(3.95, 30.72, 0.057)
    hall.add(тень)
    const знак = табличка(свой.имя)
    знак.position.set(3.95, 30.72, 2.19)
    hall.add(знак)
    R.хозяин = { снасть, машет: 0, видел: false }
  }
  if (['Обучение', 'Задачи', 'Школа'].includes(R.name)) {
    R.тропа = создатТропу(T, разделыКурсов)
    R.тропа.группа.scale.set(путьМасштаб, путьМасштаб, 1)
    R.тропа.группа.position.y = путьСдвиг
    hall.add(R.тропа.группа)
  }
  if (R.name === 'Клуб' || R.name === 'Онлайн' || R.name === 'Вдвоём') {
    setupStage(R)
    guest(5, осьСтола, стол2 + 1.17, 0, true)
    guest(0, осьСтола, стол2 - 1.17, pi, true)

    let tag = new T.Mesh(
      new T.BoxGeometry(2.57, 0.07, 0.62),
      new T.MeshBasicMaterial({ color: 0x0a302b }),
    )
    tag.position.set(-осьСтола, стол1 - 0.11, 2.64)
    hall.add(tag)
  }
}

function animateRooms(now, dt) {
  const pos = local(x, y, level)
  let enclosed = playing && pos.d > 31.65 && pos.R.open === 0 && cos(yaw + pos.R.v) > 0.33
  for (let o of galleryParts) o.visible = !enclosed
  floor.visible = reflections && !enclosed
  cheapFloor.visible = !reflections && !enclosed
  for (let R of rooms) {
    if (R.jet) R.jet.rotation.z = now * 0.00051
    R.root.visible = !enclosed || R === pos.R
    let here = pos.R === R && stair < 0,
      close = here && pos.d > 21 && pos.d < 31.6
    if (!close) R.want = false
    if (here && pos.d > 25.35 && pos.d < 31.6) R.want = true
    let t = R.want ? 1 : 0
    R.open += Math.sign(t - R.open) * min(abs(t - R.open), dt * 1.45)
    R.leaves[0].position.x = -4.1 * R.open
    R.leaves[1].position.x = 4.1 * R.open
    R.hall.visible =
      R.l === level && ((here && pos.d > 15) || R.open > 0 || hypot(x + R.S * 25, y - R.C * 25) < 8)
    R.back.visible = !R.hall.visible
    if (R.hall.visible && !R.populated) {
      populate(R)
      R.populated = true
    }
    if (R.hall.visible && R.хозяин) оживитХозяина(R, pos, now, dt)
    if (R.hall.visible && R.витрина) обновитВитрину(R.витрина)
    if (
      R.hall.visible &&
      R.табло &&
      R.name === 'Профиль' &&
      net.награды &&
      now - R.табло.спрошено > 30000
    ) {
      R.табло.спрошено = now
      net.награды
        .профил()
        .then((п) => {
          if (!п) return
          нарисоватДоску(
            'Профиль',
            [
              п.имя || 'Профиль',
              'Эло ' + п.эло + '   ·   задачи ' + п.задачи,
              'Коины ' + п.коины,
              'Побед ' + п.побед + '   ·   поражений ' + п.поражений,
              'Ничьих ' + п.ничьих + '   ·   партий ' + п.партий,
            ],
            R.табло.холст,
          )
          R.табло.карта.needsUpdate = true
        })
        .catch(() => {})
    }
    if (R.hall.visible && R.тропа) {
      const метка = версияПути + ':' + lastLesson[0]
      if (R.тропа.метка !== метка) {
        R.тропа.метка = метка
        R.тропа.обновит(состоянияТем(), lastLesson[0])
      }
      R.тропа.оживит(now)
    }
    if (R.hall.visible)
      R.items.forEach((m, j) => {
        m.rotation.z = 0.00069 * now + j
        m.position.z = art.merch[j][3] + 0.055 * sin(now * 0.002 + j)
      })
  }
}

for (let { mesh, material, arr } of groups.values()) {
  let im = new T.InstancedMesh(mesh, material, arr.length)
  arr.forEach((a, i) => im.setMatrixAt(i, a))
  s.add(im)
}
let leaves = new T.InstancedMesh(geo.floret, materials['Листва.001'], crowns.length * 12)
crowns.forEach((a, i) => {
  for (let j = 0; j < 12; j++) {
    let t = j * 2.4 + i,
      z = j / 6 - 0.91,
      rho = Math.sqrt(1 - z * z)
    leaves.setMatrixAt(
      i * 12 + j,
      a
        .clone()
        .multiply(
          new T.Matrix4()
            .makeScale(0.41, 0.34, 0.42)
            .setPosition(rho * cos(t), rho * sin(t), z * 1.16),
        ),
    )
  }
})
s.add(leaves)
if (!слабоеУстройство) {
  const пышные = new T.InstancedMesh(geo.floret, materials['Листва.002'], crowns.length * 9)
  crowns.forEach((a, i) => {
    for (let j = 0; j < 9; j++) {
      const t = j * 2.4 + i * 1.7 + 1.1,
        высота = j / 4.5 - 0.72,
        радиус = Math.sqrt(max(0, 1 - высота * высота)) * 1.28
      пышные.setMatrixAt(
        i * 9 + j,
        a
          .clone()
          .multiply(
            new T.Matrix4()
              .makeScale(0.5, 0.42, 0.5)
              .setPosition(радиус * cos(t), радиус * sin(t), высота * 1.3 + 0.55),
          ),
      )
    }
  })
  s.add(пышные)
}

const floor = new Reflector(geo[data.box], {
  textureWidth: small ? 384 : 640,
  textureHeight: small ? 256 : 384,
  clipBias: 0.002,
})
floor.scale.set(64, 64, 0.008)
let sh = floor.material
sh.vertexShader =
  'varying vec2 fl;\n' +
  sh.vertexShader.replace('vUv = textureMatrix', 'fl=position.xy*64.;vUv = textureMatrix')
sh.fragmentShader =
  'varying vec2 fl;uniform vec2 player;\n' +
  sh.fragmentShader
    .replace('blendOverlay( base.rgb, color )', `mix(vec3(.84,.723,.61)*tile*ao,reflection,.26)`)
    .replace(
      'vec4 base =',
      `
float r=length(fl);
vec2 grid=abs(fract(fl/2.5)-.5);
float vein=sin(fl.x*2.+fl.y*3.+sin(fl.x*3.)+sin(fl.y*4.+sin(fl.x*3.)));
float tile=(1.-.31*smoothstep(.495,.5,max(grid.x,grid.y)))*(.96+.042*vein-.11*pow(abs(vein),22.));
float ao=smoothstep(3.45,5.65,r)*(1.-.36*smoothstep(15.,23.,r))*(1.-.58*exp(-length(abs(fl)-vec2(8.55,7.))))*(1.-.7*exp(-3.*length((fl-player)*vec2(1.,1.6))));
vec2 shadeGrid=abs(fract(vec2(fl.x*.29+.084*fl.y,fl.y*.38-.084*fl.x))-.5);
 ao*=1.09-.32*smoothstep(.439,.5,max(shadeGrid.x,shadeGrid.y));
 vec2 p=vUv.xy/vUv.w;vec3 reflection=vec3(0.);
for(int i=-2;i<=2;i++)reflection+=texture2D(tDiffuse,p+vec2(vein*.00046,float(i)*.002)).rgb*.2;
vec4 base =`,
    )
sh.uniforms.player = { value: new T.Vector2() }
s.add(floor)
floor.renderOrder = -10
let began = 0
let hero,
  walk = 0,
  x = 0,
  y = -11,
  z = 0,
  level = 0,
  stair = -1,
  jump = 0,
  vz = 0,
  yaw = 0,
  pitch = 0.06,
  face = pi,
  turbo = false,
  mouse,
  joy,
  dx = 0,
  dy = 0,
  keys = {},
  timer
let auto = true,
  moving = false,
  паузаКамеры = 0,
  удаление = 0
$('follow').onclick = () => {
  auto = !auto
  moving = false
  паузаКамеры = 0
  $('follow').setAttribute('aria-pressed', auto)
  $('follow').textContent = auto ? 'Авто' : 'Вручную'
  hint(auto ? 'Камера следует за героем' : 'Поверни камеру пальцем или мышью')
}
const unlock = () => {
  moving = false
  паузаКамеры = 0
  keys = {}
  mouse = joy = null
  удаление = 0
  dx = dy = 0
  stick.classList.remove('двигается')
  $('nub').style.transform = ''
}
function hint(t) {
  clearTimeout(timer)
  tip.textContent = t
  tip.hidden = false
  timer = setTimeout(() => (tip.hidden = true), 4600)
}
function start() {
  if (!started && !net.hosted && !net.child) {
    started = true
    acceptState(net.sync({ op: 'join', name: menuName.value }))
  } else if (!started) {
    connect()
  } else if (state && menuName.value && menuName.value !== me().name)
    send({ op: 'name', name: menuName.value, status: me().status })
  began = performance.now()
  idle = false
  if (hero) s.remove(hero)
  hero = chars[chosen]
  hero.scale.setScalar(0.394)
  s.add(hero)
  menu.hidden = true
  hud.hidden = false
  playing = true
  setLens()
  unlock()
  hint(
    small
      ? 'Джойстик слева · Веди пальцем для обзора'
      : 'WASD · Shift · Пробел · Потяни экран для обзора',
  )
}
$('profile').onclick = () => {
  use.hidden = true
  unlock()
  playing = false
  setLens()
  menu.hidden = false
  hud.hidden = true
  enter.textContent = 'Продолжить'
}
enter.onclick = start
enter.disabled = false
enter.textContent = 'Войти во дворец'
$('reset').onclick = () => {
  x = 0
  y = -11
  level = z = jump = vz = yaw = 0
  face = pi
  pitch = 0.06
  stair = -1
  unlock()
}
function leap() {
  if (playing && jump === 0) vz = 6.2
}
$('jump').onpointerdown = leap
$('run').onclick = () => {
  turbo = !turbo
  $('run').setAttribute('aria-pressed', turbo)
}
onkeydown = (e) => {
  if (!playing || panel.open || arc.active() || забегИдет || e.target?.matches?.('input,textarea,select')) return
  if (e.code === 'KeyE' && !e.repeat) openStand()
  keys[e.code] = 1
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) leap()
  }
  if (e.code === 'Escape') $('profile').click()
}
onkeyup = (e) => delete keys[e.code]
onblur = unlock
document.addEventListener('visibilitychange', () => {
  if (document.hidden) unlock()
})
r.domElement.onpointerdown = (e) => {
  if (!playing || mouse || panel.open || e.pointerId === joy) return
  mouse = e
  r.domElement.setPointerCapture(e.pointerId)
}
stick.onpointerdown = (e) => {
  if (!playing || joy != null || panel.open) return
  e.preventDefault()
  joy = e.pointerId
  stick.setPointerCapture(joy)
  control(e)
}
function control(e) {
  if (joy === e.pointerId) {
    const a = stick.getBoundingClientRect(),
      px = e.clientX - a.left - a.width / 2,
      py = a.top + a.height / 2 - e.clientY,
      радиус = a.width * 0.302
    ;[dx, dy] = джойстик(px, py, радиус)
    stick.style.setProperty('--курс', Math.atan2(dx, dy) + 'rad')
    stick.classList.toggle('двигается', !!(dx || dy))
    $('nub').style.transform = 'translate(' + dx * радиус + 'px,' + -dy * радиус + 'px)'
  }
  if (mouse?.pointerId === e.pointerId) {
    let turn = (e.clientX - mouse.clientX) * 0.005
    yaw = angle(yaw + turn)
    паузаКамеры = 2
    pitch = max(-0.3, min(0.86, pitch + (e.clientY - mouse.clientY) * 0.004))
    mouse = e
  }
}
onpointermove = control
onpointerup = onpointercancel = stick.onlostpointercapture = r.domElement.onlostpointercapture = (e) => {
  if (e.pointerId === joy) {
    joy = null
    dx = dy = 0
    stick.classList.remove('двигается')
    $('nub').style.transform = ''
  }
  if (e.pointerId === mouse?.pointerId) {
    mouse = null
    паузаКамеры = 2
  }
}
const spots = [
  [0, -6, -7],
  [0, 6, 1],
  [0, -4, 15],
  [0, 5, 21],
  [0, -18, 2],
  [0, 17, -8],
  [0, 3, -22],
  [1, 22, 4],
  [1, -22, -4],
  [1, -3, 22],
  [1, -11, -20],
  [1, 11, 20],
  [1, -14, 16],
  [1, 12, -18],
  [2, -22, 2],
  [2, 22, -3],
  [2, 5, -21],
  [2, -5, 21],
  [2, -12, -19],
  [2, 12, 19],
]
let saved = new Set()
try {
  saved = new Set(JSON.parse(localStorage.hkpalace || '[]').filter((n) => spots[n]))
} catch {}
let coins = spots.map(([l, a, b], i) => {
  let o = new T.Mesh(
    geo.chip,
    new T.MeshStandardMaterial({
      color: 0xffcb38,
      emissive: 0xe68708,
      emissiveIntensity: 1.1,
      metalness: 0.62,
      roughness: 0.24,
    }),
  )
  o.position.set(a, b, l * 8 + 1)
  o.visible = !saved.has(i)
  s.add(o)
  return o
})
function score() {
  $('count').textContent = '◉ ' + saved.size + ' / 20'
}
score()
function step(a, b) {
  let w = abs(abs(a) - 13.5),
    d = hypot(a, b),
    deck = w <= 1.25 && abs(b) >= 11.39
  if (stair >= 0) {
    if (w > 1.25) return
    if (b >= 11.4) {
      level = stair + 1
      stair = -1
    } else if (b <= -11.4) {
      level = stair
      stair = -1
    }
  } else {
    if (
      barrier(a, b) ||
      d < 4.46 ||
      trees.some(([u, v, h]) => abs(h - level * 8) < 0.15 && hypot(a - u, b - v) < 1.17)
    )
      return
    if (pillar(a, b, level, 1.14)) return
    if (w < 1.25 && y <= -11.4 && b > -11.4 && level < 2) stair = level
    else if (w < 1.25 && y >= 11.4 && b < 11.4 && level > 0) stair = level - 1
    else if (level > 0 && d < крайАтриума(a, b) + 0.64 && (!deck || (level === 2 && b < 0 && b > -11.8))) return
    else if (!level && w < 1.89 && b > -11.4 && b < -3.2) return
  }
  x = a
  y = b
  z = stair < 0 ? level * 8 : (stair + (y + 11.4) / 22.8) * 8
}
function tick(dt) {
  let h = dx + (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0),
    v = dy + (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0)
  const speed = turbo || keys.ShiftLeft || keys.ShiftRight ? 7.5 : 4.1
  паузаКамеры = max(0, паузаКамеры - dt)
  moving = false
  if (hypot(h, v) > 0.015) {
    if (auto && !r.draw && !mouse && !паузаКамеры && stair < 0 && hypot(x, y) > 21) {
      const { R, u, d } = local(x, y, level)
      yaw = автокамера(yaw, h, v, u, d, -R.v, dt)
    }
    if (auto && !r.draw && !mouse && !паузаКамеры && stair >= 0 && v > 0.4 && abs(h) < 0.08) {
      const поправка = angle((cos(yaw) < 0 ? pi : 0) - yaw)
      if (abs(поправка) < 0.38) yaw = angle(yaw + поправка * (1 - Math.exp(-5 * dt)))
    }
    const [vx, vy] = движение(h, v, r.draw ? 0 : yaw)
    const a = x, b = y
    let X = a + vx * speed * dt
    const Y = b + vy * speed * dt
    if (stair >= 0) {
      const ось = Math.sign(a) * 13.5
      X = max(ось - 1.22, min(ось + 1.22, X))
    }
    step(X, Y)
    if (x === a && y === b) {
      if (vx) step(X, b)
      if (vy) step(x, Y)
    }
    const путь = hypot(x - a, y - b)
    moving = путь > 1e-6
    if (moving) {
      face = angle(face + angle(pi - Math.atan2(vx, vy) - face) * (1 - Math.exp(-19 * dt)))
      walk += путь * 2.52
    }
  }
  vz -= 18 * dt
  jump = max(0, jump + vz * dt)
  if (!jump) vz = 0
  for (let [o, side] of limbs) o.rotation.x = side * (jump ? 0.39 : moving ? 0.51 * sin(walk) : 0)
  for (let [i, o] of coins.entries())
    if (
      o.visible &&
      hypot(o.position.x - x, o.position.y - y) < 0.86 &&
      abs(o.position.z - z - jump - 1) < 1.2
    ) {
      o.visible = false
      saved.add(i)
      score()
      try {
        localStorage.hkpalace = JSON.stringify([...saved])
      } catch {}
      hint(
        saved.size === 20 ? 'Все 20 монет найдены!' : 'Монета найдена · ' + saved.size + ' из 20',
      )
    }
}
let last = performance.now()
const quality = $('quality')
const cheapFloor = new T.Mesh(
  geo[data.box],
  new T.MeshStandardMaterial({ color: 0xe1d0b9, roughness: 0.27 }),
)
cheapFloor.scale.copy(floor.scale)
s.add(cheapFloor)
cheapFloor.material.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 tiles;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntiles=position.xy*64.;',
    )
  shader.fragmentShader =
    'varying vec2 tiles;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec2 grid=abs(fract(tiles/2.5)-.5);
 vec2 lightGrid=abs(fract(vec2(tiles.x*.29+.084*tiles.y,tiles.y*.38-.084*tiles.x))-.5);
 float sun=1.-smoothstep(.43,.49,max(lightGrid.x,lightGrid.y));
 float vein=sin(tiles.x*2.+tiles.y*3.+sin(tiles.x*3.)+sin(tiles.y*4.+sin(tiles.x*3.)));
 outgoingLight*=.74+.26*sun-.2*smoothstep(.488,.5,max(grid.x,grid.y))+.043*vein-.13*pow(abs(vein),18.);
 outgoingLight*=1.-.3*smoothstep(16.,24.,length(tiles));
 #include <opaque_fragment>`,
    )
}
let reflections
function reflection(v) {
  reflections = v
  floor.visible = v
  cheapFloor.visible = !v
  quality.setAttribute('aria-pressed', v)
  quality.textContent = v ? 'Блики ✓' : 'Блики'
}
let slowFrames = 0,
  manualQuality = false
reflection(!matchMedia('(pointer:coarse)').matches)
quality.onclick = () => {
  manualQuality = true
  reflection(!reflections)
}
const galleryParts = s.children.filter((o) => o.isInstancedMesh || o === rotor)
const отсечь = оптимизироватьПакеты(galleryParts)
const мобильный = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const период = периодКадра(мобильный)
let следующийКадр = 0
const panel = $('panel'),
  use = $('use'),
  content = $('content')
function targetAction() {
  if (!playing || stair >= 0 || jump > 0.08) return
  let { R, u, d } = local(x, y, level)
  if (d >= 21.35 && d < 25.35 && abs(u) < 3.25 && R.open < 0.98)
    return { R, label: 'Открыть', door: true, x: 0, y: 25.25 }
  if (d < 25.35) return
  if (['Обучение', 'Задачи', 'Школа'].includes(R.name) && d > переход && d < конец) {
    for (let j = 0; j < 21; j++) {
      let [cx, cy] = план('academy', ...stagePoint(j))
      if (abs(u - cx) < 1.13 * путьМасштаб && abs(d - cy) < 0.89 * путьМасштаб)
        return { R, course: j, label: j + 1 + ' · ' + COURSES[j].title, x: cx, y: cy }
    }
  }
  if (R.витрина) {
    const место = ближнееМесто(R.витрина.места, u, d)
    if (место)
      return {
        R,
        label: 'Приз · ' + место.товар.name + ' · ' + место.товар.price + ' 🪙',
        приз: место.товар,
        x: место.u,
        y: место.d,
      }
  }
  let item = R.items.findIndex((m) => hypot(u - m.position.x, d - m.position.y) < 3.25)
  if (item >= 0)
    return {
      R,
      label: 'Витрина призов',
      item,
      x: R.items[item].position.x,
      y: R.items[item].position.y,
    }
  if (abs(d - 30) < 2.85 && abs(u) < 2.95 && R.mode !== 'shop')
    return {
      R,
      label:
        R.name === 'Задачи'
          ? 'Решить задачу'
          : ['Вдвоём', 'Клуб', 'Онлайн', 'Дуэли'].includes(R.name)
            ? 'Начать игру'
            : R.name,
      x: 0,
      y: 30,
    }
  if (
    ['Клуб', 'Онлайн', 'Вдвоём'].includes(R.name) &&
    ((abs(u + осьСтола) < 2.35 && abs(d - стол1) < 2.57) ||
      (abs(u - осьСтола) < 2.35 && abs(d - стол2) < 2.57))
  )
    return {
      R,
      watch: true,
      label: u < 0 && currentTable() ? 'Смотреть в эфире' : 'Смотреть запись',
      x: Math.sign(u) * осьСтола,
      y: u < 0 ? стол1 : стол2,
    }
  if (R.mode !== 'shop' && abs(abs(u) - осьСтола) < 2.37 && min(abs(d - стол1), abs(d - стол2)) < 2.6)
    return {
      R,
      label: R.mode === 'games' ? R.name : 'К столу',
      x: Math.sign(u) * осьСтола,
      y: d < (стол1 + стол2) / 2 ? стол1 : стол2,
    }
  if (R.mode === 'shop' && abs(u) > ширина(d) - 2.25)
    return { R, label: 'Витрина', shelf: true, x: Math.sign(u) * ширина(d), y: d }
}
const near = () => targetAction()?.R
function nearby() {
  if (!state || stair !== -1 || jump > 0.1 || !playing) return
  return [...state.users, ...жители]
    .filter(
      (p) => p.id !== state.me && p.online && abs(p.z - z) < 1.5 && hypot(p.x - x, p.y - y) < 2.7,
    )
    .sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y))[0]
}
function proximity() {
  let t = targetAction()
  const player = nearby()
  if (!t && player) t = { label: 'Поговорить · ' + player.name }
  use.hidden = !t || !playing
  use.dataset.door = String(!!t?.door)
  if (t) {
    tip.hidden = true
    let label = (small ? '' : 'E   ·   ') + t.label
    if (use.textContent !== label) use.textContent = label
  }
}
let active, tap
const фотоЛавки = new Map()
function фотоТовара(адрес, готово) {
  let запис = фотоЛавки.get(адрес)
  if (!запис) {
    запис = { картинка: new Image(), готова: false, ждут: [] }
    фотоЛавки.set(адрес, запис)
    запис.картинка.crossOrigin = 'anonymous'
    запис.картинка.referrerPolicy = 'no-referrer'
    запис.картинка.onload = () => {
      запис.готова = true
      for (const дело of запис.ждут.splice(0)) дело()
    }
    запис.картинка.onerror = () => { запис.ждут.length = 0; фотоЛавки.delete(адрес) }
    запис.картинка.src = адрес
  }
  if (!запис.готова && готово) запис.ждут.push(готово)
  return запис.готова ? запис.картинка : null
}
function рисоватМесто(м) {
  const п = м.холст.getContext('2d'), т = м.товар
  п.fillStyle = '#0a3029'
  п.fillRect(0, 0, 384, 480)
  п.strokeStyle = '#ceaa68'
  п.lineWidth = 3
  п.strokeRect(9, 9, 366, 462)
  п.textAlign = 'center'
  п.textBaseline = 'middle'
  const фото = т?.images[0] ? фотоТовара(т.images[0], () => м.товар?.images[0] === т.images[0] && рисоватМесто(м)) : null
  if (фото) {
    п.fillStyle = '#fffdf6'
    п.fillRect(18, 18, 348, 306)
    const k = min(328 / фото.naturalWidth, 286 / фото.naturalHeight)
    const w = фото.naturalWidth * k, h = фото.naturalHeight * k
    п.drawImage(фото, 192 - w / 2, 171 - h / 2, w, h)
  } else {
    const свет = п.createRadialGradient(192, 148, 4, 192, 148, 210)
    свет.addColorStop(0, '#296450')
    свет.addColorStop(1, '#0a3029')
    п.fillStyle = свет
    п.fillRect(18, 18, 348, 306)
    п.fillStyle = '#f1c878'
    // Золотая корона не зависит от набора символов на телефоне.
    п.beginPath()
    п.moveTo(117, 205)
    for (const [x, y] of [[96, 114], [152, 159], [192, 92], [232, 159], [288, 114], [267, 205]])
      п.lineTo(x, y)
    п.closePath()
    п.fill()
    п.fillRect(117, 215, 150, 13)
    for (const [x, y] of [[96, 108], [192, 84], [288, 108]]) {
      п.beginPath()
      п.arc(x, y, 9, 0, 2 * pi)
      п.fill()
    }
  }
  п.fillStyle = '#fff7dc'
  п.font = 'bold 25px system-ui, sans-serif'
  const имя = т?.name || 'Ход Конём'
  let строка = '', строки = []
  for (const слово of имя.split(/\s+/)) {
    const новая = строка ? строка + ' ' + слово : слово
    if (строка && п.measureText(новая).width > 334) {
      строки.push(строка)
      строка = слово
    } else строка = новая
  }
  строки.push(строка)
  if (строки.length > 2) {
    while (п.measureText(строки[1] + '…').width > 330) строки[1] = строки[1].slice(0, -1)
    строки[1] += '…'
  }
  строки.slice(0, 2).forEach((текст, i) => п.fillText(текст, 192, строки.length === 1 ? 364 : 349 + i * 31, 338))
  п.fillStyle = '#f3ca78'
  п.fillRect(53, 405, 278, 49)
  п.fillStyle = '#103d32'
  п.font = 'bold 26px system-ui, sans-serif'
  п.fillText(т ? т.price + ' коинов' : 'Скоро в витрине', 192, 429, 256)
  м.карта.needsUpdate = true
}
function создатВитрину(hall) {
  const места = экспонаты(местаВитрины())
  for (const м of места) {
    м.холст = document.createElement('canvas')
    м.холст.width = 384
    м.холст.height = 480
    м.карта = new T.CanvasTexture(м.холст)
    м.карта.colorSpace = T.SRGBColorSpace
    м.карта.anisotropy = 4
    м.товар = null
    const узел = new T.Group(),
      рама = new T.Mesh(new T.BoxGeometry(2.59, 0.07, 3.19), materials['Латунь']),
      лист = new T.Mesh(
        new T.PlaneGeometry(2.48, 3.1),
        new T.MeshBasicMaterial({ map: м.карта, toneMapped: false }),
      )
    рама.position.y = 0.045
    лист.rotation.x = pi / 2
    узел.add(рама, лист)
    узел.position.set(м.u, м.d, м.z)
    узел.rotation.z = м.поворот
    hall.add(узел)
    рисоватМесто(м)
  }
  return { места, версия: -1, спрошено: -1e9 }
}
function обновитВитрину(в) {
  const лавка = net.лавка
  if (!лавка) return
  const сейчас = performance.now()
  if (сейчас - в.спрошено > 30000) {
    в.спрошено = сейчас
    лавка.загрузит()
  }
  if (в.версия === лавка.версия) return
  в.версия = лавка.версия
  в.места.forEach((м, и) => {
    const т = лавка.товары[и] || null
    if (м.товар?.id === т?.id && м.товар?.price === т?.price && м.товар?.name === т?.name && м.товар?.images[0] === т?.images[0]) {
      м.товар = т
      return
    }
    м.товар = т
    рисоватМесто(м)
  })
}
function словоЛавки(итог) {
  if (итог.ok)
    return ведущий.сказат(
      'Поздравляю с призом! Забрать его можно у администратора школы.',
      'good',
      'радост',
    )
  if (итог.вид === 'доступ')
    return ведущий.сказат(
      'Покупать могут только ученики школы. Подойди к администратору — он откроет доступ.',
      'warning',
      'думает',
    )
  if (итог.вид === 'монеты')
    return ведущий.сказат(
      'Пока не хватает коинов. Заработай ещё и возвращайся!',
      'warning',
      'думает',
    )
  ведущий.сказат(итог.текст, 'error', 'нет')
}
function showcase(сообщение = '') {
  const лавка = net.лавка
  screen('Магазин', 'Призы школы за коины')
  panel.classList.add('academy', 'лавка')
  content.dataset.лавка = 'список'
  if (!лавка) {
    add('p', 'Магазин работает в общем зале. Войди в сеть, чтобы увидеть призы и свои коины.')
    schoolPage('Магазин школы за коины', '/shop')
    return
  }
  лавка.загрузит().then(() => {
    if (
      panel.open &&
      content.dataset.лавка === 'список' &&
      content.dataset.версия !== String(лавка.версия)
    )
      showcase(сообщение)
  })
  content.dataset.версия = String(лавка.версия)
  if (!лавка.готова) {
    add('div', 'Загружаем призы…').className = 'status'
    return
  }
  if (лавка.ошибка) {
    add('p', 'Не удалось загрузить магазин. Проверь связь.')
    action('Повторить', () => лавка.загрузит(true).then(() => showcase()))
  }
  const баланс = add('div')
  баланс.className = 'лавкаБаланс'
  add('span', лавка.вошел ? 'У вас' : 'Войдите в аккаунт, чтобы покупать', null, баланс)
  if (лавка.вошел) add('b', лавка.монеты + ' 🪙', null, баланс)
  if (лавка.вошел && !лавка.доступ) {
    const замок = add('div')
    замок.className = 'лавкаЗамок'
    add('strong', '🔒 Нет доступа к покупкам', null, замок)
    add('span', НЕТ_ДОСТУПА, null, замок)
  }
  if (сообщение) add('div', сообщение).className = 'status success'
  const сетка = add('div')
  сетка.className = 'лавкаСетка'
  for (const т of лавка.товары) {
    const карточка = add('button', '', () => товарЛавки(т), сетка)
    карточка.className = 'лавкаТовар'
    const знак = add('span', '♞', null, карточка)
    знак.className = 'лавкаКадр'
    if (т.images[0]) {
      const фото = add('img', '', null, знак)
      фото.alt = ''
      фото.loading = 'lazy'
      фото.referrerPolicy = 'no-referrer'
      фото.onerror = () => фото.remove()
      фото.src = т.images[0]
    }
    add('strong', т.name, null, карточка)
    add('em', т.price + ' 🪙', null, карточка)
  }
  if (!лавка.товары.length && !лавка.ошибка) add('p', 'Призы скоро появятся.')
  else add('div', 'Призов в магазине · ' + лавка.товары.length).className = 'legend'
  schoolPage('Магазин на сайте школы', '/shop')
}
function товарЛавки(т, кадр = 0, ответ = null, покупает = false) {
  const лавка = net.лавка
  if (!лавка) return showcase()
  screen(т.name, 'Приз школы   ·   ' + т.price + ' 🪙')
  panel.classList.add('academy', 'лавка')
  content.dataset.лавка = 'товар:' + т.id
  const рама = add('div')
  рама.className = 'лавкаФото'
  if (т.images.length) {
    const фото = add('img', '', null, рама)
    фото.alt = т.name
    фото.referrerPolicy = 'no-referrer'
    фото.src = т.images[кадр]
    if (т.images.length > 1) {
      add(
        'button',
        '‹',
        () => товарЛавки(т, (кадр + т.images.length - 1) % т.images.length, ответ),
        рама,
      ).className = 'назад'
      add('button', '›', () => товарЛавки(т, (кадр + 1) % т.images.length, ответ), рама).className =
        'вперед'
      add('small', кадр + 1 + ' / ' + т.images.length, null, рама)
    }
  } else add('span', '♞', null, рама)
  if (т.description) add('p', т.description)
  if (лавка.вошел) {
    const свои = add('div', 'У вас: ' + лавка.монеты + ' 🪙')
    свои.className = 'лавкаСвои ' + (лавка.монеты >= т.price ? 'хватает' : 'мало')
  }
  if (ответ) add('div', ответ.текст).className = 'лавкаОтвет ' + (ответ.ok ? 'куплено' : ответ.вид)
  const вид = кнопкаПокупки(лавка, т, покупает)
  async function покупка() {
    товарЛавки(т, кадр, null, true)
    const итог = await лавка.купит(т)
    словоЛавки(итог)
    if (!panel.open || content.dataset.лавка !== 'товар:' + т.id) return
    if (итог.ok) return showcase(итог.текст)
    if (итог.вид === 'нет')
      return лавка.загрузит(true).then(() => panel.open && showcase(итог.текст))
    товарЛавки(т, кадр, итог)
  }
  const кнопка = action(вид.текст, () => {
    if (!лавка.доступ) return покупка()
    screen('Подтвердить покупку?', '«' + т.name + '»   ·   ' + т.price + ' 🪙')
    panel.classList.add('academy', 'лавка')
    content.dataset.лавка = 'товар:' + т.id
    add('p', 'После покупки останется ' + (лавка.монеты - т.price) + ' 🪙.')
    action('Подтвердить', покупка)
    action('Отмена', () => товарЛавки(т, кадр))
  })
  кнопка.disabled = вид.выключена
  кнопка.classList.add('лавкаКупит')
  action('‹  Все призы', () => showcase())
}
function openStand() {
  let t = targetAction()
  if (panel.open) return
  if (!t) {
    let p = nearby()
    if (p) openPerson(p)
    return
  }
  if (t.door) {
    t.R.want = true
    return
  }
  unlock()
  active = t.R
  panel.showModal()
  встретит(active)
  if (t.course != null) {
    let j = t.course
    темаПути(j)
  } else if (t.watch) {
    if (currentTable() && t.x < 0) live(currentTable().id)
    else watchDemo()
  } else if (t.shelf) showcase()
  else if (t.приз) товарЛавки(t.приз)
  else if (t.item != null) showcase()
  else if (active.name === 'Задачи') tasks()
  else home()
}

use.onclick = openStand
panel.onclose = () => {
  if (panel.open) return
  netView = null
  liveSelected = ''
  stopVoice()
  ведущий.скрыт()
  refreshClock = () => {}
  unlock()
  active = null
}
$('close').onclick = () => panel.close()
r.domElement.addEventListener('pointerdown', (e) => (tap = e))
r.domElement.addEventListener('pointerup', (e) => {
  let R = near()
  if (
    !R ||
    !tap ||
    tap.pointerId !== e.pointerId ||
    hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 9
  )
    return
  let ray = new T.Raycaster()
  ray.layers.enable(2)
  ray.setFromCamera(
    new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
    c,
  )
  let localRay = ray.ray.applyMatrix4(new T.Matrix4().makeRotationZ(-R.v))
  let t = targetAction()
  if (
    t &&
    localRay.intersectsBox(
      new T.Box3(
        new V(t.x - 1.5, t.y - 1.4, level * 8),
        new V(t.x + 1.5, t.y + 1.4, level * 8 + (t.door ? 5 : 3.1)),
      ),
    )
  )
    openStand()
})
import { Chess } from 'chess.js'
import { getOpeningName } from './openings.ts'
let timers = {},
  refreshClock = () => {},
  localTC = '10+0'
function clockLabel(ms) {
  let v = Math.ceil(Math.max(0, ms) / 1000)
  return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0')
}
function syncClock(mode, g) {
  let clock = timers[mode],
    now = performance.now()
  if (!clock || clock.done || g.isGameOver()) return
  if (clock.start != null) {
    let k = g.turn()
    clock[k] = max(0, clock[k] - (now - clock.start))
    if (clock[k] === 0) clock.done = k === 'w' ? 'Время белых истекло' : 'Время чёрных истекло'
  }
  clock.start = now
}
setInterval(() => {
  if (panel.open) refreshClock()
}, 180)
function arrow(grid, m) {
  let coords = (s) => [(s.charCodeAt(0) - 97) * 100 + 50, (8 - Number(s[1])) * 100 + 50]
  let [a, b] = coords(m.from),
    [c, d] = coords(m.to)
  grid.insertAdjacentHTML(
    'beforeend',
    '<svg viewBox="0 0 800 800"><defs><marker id="arr" markerWidth="3" markerHeight="3" refX="2.5" refY="1.5" orient="auto"><path fill="#ffbe2b" d="M0 0L3 1.5L0 3Z"/></marker></defs><path d="M' +
      a +
      ' ' +
      b +
      ' L' +
      c +
      ' ' +
      d +
      '" stroke="#ffbe2b" stroke-width="15" opacity=".88" marker-end="url(#arr)"/></svg>',
  )
}

let games = {},
  historyLog = [],
  solved = 0
try {
  let h = JSON.parse(localStorage.palaceGames)
  historyLog = h.log || []
  solved = h.count || 0
} catch {}
function save() {
  try {
    localStorage.palaceGames = JSON.stringify({ log: historyLog, count: solved })
  } catch {}
}
function add(t, str = '', fn, parent = content) {
  let el = document.createElement(t)
  el.textContent = str
  if (fn) el.onclick = fn
  parent.append(el)
  return el
}
function screen(title, desc) {
  netView = null
  panel.classList.remove('clubUI', 'liveUI')
  if (panel.classList.contains('training') && title !== 'Игра с тренером') stopVoice()
  panel.classList.remove('match', 'trail', 'focus', 'academy', 'numbers', 'training', 'challenge')
  refreshClock = () => {}
  panel.scrollTop = 0
  delete content.dataset.лавка
  content.replaceChildren()
  $('tag').textContent = 'ЭТАЖ ' + (active.l + 1) + '   /   ' + active.name.toUpperCase()
  add('h2', title)
  if (desc) add('p', desc)
  const слова = репликаЭкрана(title)
  if (слова && performance.now() > молчит) ведущий.сказат(слова)
}
const action = (t, f) => add('button', t, f),
  back = () => action('‹   К стенду', home)
const ведущий = создатВедущего({
  T,
  панел: panel,
  облик: (и) => (chars[и] || chars[0]).clone(),
  портреты: portraits,
  слабое: слабоеУстройство,
  плоский: !!r.draw,
})
let молчит = 0
function встретит(R) {
  const х = R && хозяин(R.name)
  if (!х) return ведущий.скрыт()
  ведущий.показат(х, { привет: х.привет, снова: х.снова, ключ: R.name })
  молчит = performance.now() + 700
}
function сменаХозяина(комната) {
  const х = хозяин(комната)
  if (!х || !panel.open || !ведущий.кто || active?.name !== 'Клуб' || ведущий.кто.имя === х.имя)
    return
  ведущий.показат(х, { привет: х.привет, снова: х.снова, ключ: комната })
  молчит = performance.now() + 700
}
const lessons = [
  [
    'Итальянская партия',
    'e4 e5 Nf3 Nc6 Bc4',
    'Слон на c4 смотрит на пешку f7. Её защищает только король.',
  ],
  ['Испанская партия', 'e4 e5 Nf3 Nc6 Bb5', 'Слон на b5 атакует коня, который защищает пешку e5.'],
  [
    'Ферзевый гамбит',
    'd4 d5 c4',
    'Белые предлагают пешку на c4, чтобы отвлечь чёрную пешку от центра.',
  ],
]
function study() {
  screen('Дебюты', 'Выбери пример и пройди его ход за ходом.')
  for (let [title, line, desc] of lessons)
    action(title, () => {
      let n = 0,
        seq = line.split(' ')
      function show() {
        let g = new Chess()
        seq.slice(0, n).forEach((m) => g.move(m))
        screen(
          title,
          n === seq.length ? desc : 'Ход ' + (n + 1) + ' из ' + seq.length + '   ·   ' + seq[n],
        )
        board(g)
        if (n < seq.length)
          action('Показать ход  ' + seq[n], () => {
            n++
            show()
          })
        if (n)
          action('На ход назад', () => {
            n--
            show()
          })
        action('Все дебюты', study)
        back()
      }
      show()
    })
  back()
}
import { PIECE_SVG } from './pieces.ts'
import { BOARD_THEMES } from './themes.ts'
import { LEVELS } from './difficulty.ts'
import { COURSES, COURSE_SECTIONS } from './courses.ts'
import { COACHES } from './trainer.ts'
const readPref = (n, f) => {
  try {
    return JSON.parse(localStorage.getItem('vista' + n)) ?? f
  } catch {
    return f
  }
}
function pref(n, v) {
  try {
    localStorage.setItem('vista' + n, JSON.stringify(v))
  } catch {}
}
let theme = BOARD_THEMES[readPref('theme', 0)] || BOARD_THEMES[0],
  progress = readPref('progress', {}),
  lastLesson = readPref('last', [0, 214])
const levelTitles = ['Детский', 'Начинающий', 'Средний', 'Сложный', 'Эксперт']
function board(g, sel, click, flipped = false) {
  panel.classList.add('match')
  let grid = add('div')
  grid.className = 'grid chessboard'
  let targets = sel ? g.moves({ square: sel, verbose: true }).map((m) => m.to) : [],
    last = g.history({ verbose: true }).at(-1)
  let pieces = g.board().flat()
  for (let j = 0; j < 64; j++) {
    let i = flipped ? 63 - j : j,
      p = pieces[i],
      sq = 'abcdefgh'[i % 8] + (8 - (i >> 3)),
      el = add('button', '', click ? () => click(sq) : null, grid)
    if (j % 8 === 0) el.dataset.rank = sq[1]
    if (j >= 56) el.dataset.file = sq[0]
    el.setAttribute('aria-label', sq)
    let tone = (i + (i >> 3)) % 2 ? 'dark' : 'light'
    el.style.backgroundColor = theme[tone]
    if (theme.ornament)
      el.style.backgroundImage =
        'url("data:image/svg+xml,' + encodeURIComponent(theme.ornament[tone]) + '")'
    if (last && (sq === last.from || sq === last.to)) el.classList.add('recent')
    if (p) {
      el.innerHTML = PIECE_SVG[p.color + p.type]
      if (p.type === 'k' && p.color === g.turn() && g.isCheck()) el.classList.add('alarm')
    }
    if (sq === sel) el.classList.add('pick')
    if (targets.includes(sq)) el.classList.add(p ? 'take' : 'legal')
  }
  return grid
}
function palettes(ret) {
  screen('Доска', 'Выбери оформление для партий и задач')
  let box = add('div')
  box.className = 'tiles'
  BOARD_THEMES.forEach((t, i) => {
    let b = add(
      'button',
      (t === theme ? '✓ ' : '') + t.name,
      () => {
        theme = t
        pref('theme', i)
        ret()
      },
      box,
    )
    let sw = add('div', '', null, b)
    sw.className = 'sample'
    for (let j = 0; j < 8; j++) {
      let el = add('i', '', null, sw),
        tone = (j + (j >> 2)) % 2 ? 'dark' : 'light'
      el.style.background = t[tone]
      if (t.ornament)
        el.style.backgroundImage =
          'url("data:image/svg+xml,' + encodeURIComponent(t.ornament[tone]) + '")'
      if (j === 2 || j === 5) el.innerHTML = PIECE_SVG[j === 2 ? 'bn' : 'wn']
    }
  })
  action('Назад', ret)
}
function row(icon, title, sub, cb, color = '#d1efe4', elo = '') {
  let b = action('', cb)
  b.className = 'row'
  let sign = add('span', icon, null, b)
  sign.style.background = color
  let t = add('div', '', null, b)
  add('strong', title, null, t)
  add('em', sub, null, t)
  if (elo) add('b', elo + ' ELO', null, b)
  add('span', '›', null, b)
}
function directory(l) {
  screen('Карта дворца', 'Выбери этаж и зал. Переход перенесёт героя ко входу.')
  let bar = add('div')
  bar.className = 'switch'
  ;['1 · Клуб', '2 · Академия', '3 · Игры'].forEach(
    (n, i) => (add('button', n, () => directory(i), bar).className = l === i ? 'on' : ''),
  )
  let tiles = add('div')
  tiles.className = 'tiles'
  for (let R of rooms.slice(l * 8, l === 2 ? 19 : l * 8 + 8))
    add(
      'button',
      R.name,
      () => {
        panel.close()
        if (!playing) start()
        stair = -1
        level = l
        z = l * 8
        jump = vz = 0
        pitch = 0.035
        yaw = -R.v
        face = pi + R.v
        x = -R.S * 22.5
        y = R.C * 22.5
        unlock()
        tip.hidden = true
      },
      tiles,
    )
  action('В разделы', lounge)
}
function lounge() {
  сменаХозяина('Клуб')
  screen('Играть', 'Ход Конём   ·   Быстрый выбор')
  panel.classList.add('academy')
  banner('Твой шахматный клуб', 'Выбери игру или продолжи обучение')
  row('♞', 'Игра с компьютером', '5 уровней сложности', levels, '#b8e5cb')
  row('✈', 'Воздушный бой', '3 этаж · Миссии и свободный полёт', sortie, '#ffd081')
  row('⚑', 'Гонки', '3 этаж · Свободная езда и горный спринт', garage, '#dcf69f')
  row('♞', 'Бег по крышам', '3 этаж · Зимний город', забегСтарт, '#ffe2a6')
  row('✦', 'Решать задачи', 'Номера, уровни, темы и штурм', tasks, '#fae4a4')
  row('♜', 'Игра с тренером', 'Алия и Павел', trainers, '#bbdcfc')
  row('♟', 'Вдвоём', 'Игра на одном экране', () => chess('Вдвоём'), '#f5c9a6')
  row('✓', 'Обучение', '21 курс · 4 раздела', courses)
  row('☻', 'Друзья', 'Найти игрока, написать или вызвать на партию', () => friends(), '#ecdaf8')
  row(
    '♜',
    'Разделы школы',
    'Профиль, магазин, турниры, рейтинг и анализ',
    schoolSections,
    '#ffdf9f',
  )
  row('♛', 'Партии в зале', 'Открытые столы и архив', () => visit(tables), '#f9dfa3')
  row('▦', 'Доска', '11 вариантов оформления', () => palettes(lounge))
  action('Карта дворца', () => directory(level))
}
function levels() {
  screen('Игра с компьютером', 'Выбери уровень')
  LEVELS.forEach((l, i) =>
    row(
      l.emoji,
      levelTitles[i],
      ['Учимся вместе!', 'Первые шаги', 'Серьёзная игра', 'Для опытных', 'Уровень мастера'][i],
      () => computer(i),
      ['#ffdf82', '#a3d984', '#94cceb', '#ffac70', '#d1abf7'][i],
      l.elo,
    ),
  )
  add(
    'p',
    'Офлайн два старших уровня используют одинаковую силу движка. ELO обозначает уровень в приложении.',
  )
  action('‹  Играть', lounge)
}
import { accuracyPct, moveLoss, classifyLoss } from './trainer.ts'
import { light, makeAnalyst } from './analysis.js'
import { reason, describe, risk, say, suggest } from './insights.js'
import { voiceUI, speak, stopVoice } from './speech.js'
const inspectPosition = makeAnalyst()
function training(i, coach) {
  const g = new Chess(),
    friendly = !i,
    log = [],
    ratings = []
  let selected = '',
    help,
    busy = false,
    lastNote,
    waiting = '',
    review = null,
    mode = ''
  function comment(text, kind = '', tip = '', speech = '') {
    lastNote = { text, kind, tip, speech: say(speech || [text, tip].join(' ')) }
    log.push(lastNote)
    if (log.length > 30) log.shift()
  }
  function announce() {
    show()
    speak(coach, lastNote)
    ведущий.сказат(
      [lastNote.text, lastNote.tip].filter(Boolean).join(' '),
      lastNote.kind || 'info',
      log.length < 2 ? 'привет' : настрой(lastNote.kind),
    )
  }
  function variation(fen, info) {
    let line = new Chess(fen),
      result = []
    for (let u of info.line.slice(0, 4)) {
      try {
        let notation = line.move(u)
        result.push(notation.san)
      } catch {
        break
      }
    }
    if (result.length > 1) lastNote.variation = 'Вариант до хода · ' + result.join('  ')
  }
  function isCurrent(grid) {
    return panel.open && grid.isConnected
  }
  function coachCard() {
    const card = add('div')
    card.className = 'coachCard'
    const top = add('div', '', null, card)
    top.className = 'coachTop'
    const img = add('img', '', null, top)
    img.src = portraits[i ? 3 : 0]
    img.alt = ''
    add('strong', coach.name, null, top)
    add(
      'span',
      ratings.length
        ? 'Точность ' + accuracyPct(ratings.filter(Boolean).length, ratings.length) + '%'
        : 'Тренировка',
      null,
      top,
    )
    const body = add('div', lastNote.text, null, card)
    body.className = 'feedback ' + lastNote.kind
    body.setAttribute('aria-live', 'polite')
    if (lastNote.tip) add('div', lastNote.tip, null, card).className = 'coachTip'
    if (review && !busy) {
      const b = add('button', 'Сравнить ходы на доске', () => compare(false), card)
      b.className = 'compareBtn'
    }
    voiceUI(coach, lastNote, card)
    let more = add('details', '', null, card)
    add('summary', 'Разбор · ' + log.length + (mode ? '  ·  ' + mode : ''), null, more)
    for (let item of log.slice().reverse()) {
      add('p', item.text + ' ' + item.tip, null, more)
      if (item.variation) add('div', item.variation, null, more).className = 'status'
    }
  }
  function undo() {
    if (g.turn() === 'w') g.undo()
    g.undo()
    ratings.pop()
    selected = ''
    help = null
    review = null
  }
  function compare(original) {
    if (!review) return
    const move = original ? review.played : review.best
    screen('Игра с тренером', 'Позиция перед твоим ходом')
    panel.classList.add('training')
    const grid = board(new Chess(review.fen), move.from, null)
    arrow(grid, move)
    if (original) grid.querySelector('svg:last-child').style.filter = 'hue-rotate(-40deg)'
    const nav = add('div')
    nav.className = 'toolrow'
    add('button', 'Твой ход · ' + review.played.san, () => compare(true), nav).classList.toggle(
      'chosen',
      original,
    )
    add('button', 'Совет · ' + review.best.san, () => compare(false), nav).classList.toggle(
      'chosen',
      !original,
    )
    add('div', original ? review.text : review.tip).className = 'coachTip'
    action('К партии', show)
    action('Переиграть с подсказкой', () => {
      let m = review.best
      undo()
      selected = m.from
      help = m
      comment(
        'Твой ход. Стрелка показывает вариант тренера.',
        'info',
        'Попробуй ' + suggest(m) + '. ' + reason(g.fen(), m),
      )
      announce()
    })
  }
  async function hint() {
    if (busy) return
    stopVoice()
    busy = true
    waiting = 'Подбираю ход…'
    let grid = show()
    try {
      const fen = g.fen(),
        info = await inspectPosition(fen)
      if (!isCurrent(grid)) return
      mode = info.mode
      help = new Chess(fen).move(info.best)
      selected = help.from
      comment(
        (friendly ? 'Попробуй ' : 'Предлагаю ') + suggest(help) + '.',
        'info',
        reason(fen, help),
      )
      variation(fen, info)
    } catch {
      if (!isCurrent(grid)) return
      help = g
        .moves({ verbose: true })
        .sort((a, b) => Number(b.san.endsWith('#')) - Number(a.san.endsWith('#')))[0]
      selected = help.from
      comment('Один из возможных ходов. ' + describe(help) + '.', 'info', reason(g.fen(), help))
    }
    busy = false
    announce()
  }
  async function commit(move) {
    if (busy) return
    stopVoice()
    const before = g.fen(),
      played = g.move(move.lan)
    selected = ''
    help = null
    review = null
    busy = true
    waiting = 'Разбираю ход ' + played.san + '…'
    const grid = show(),
      after = g.fen(),
      over = g.isGameOver()
    let a = await inspectPosition(before)
    if (!isCurrent(grid)) return
    let b = over
      ? { score: g.isCheckmate() ? -3000 : 0, mode: a.mode }
      : await inspectPosition(after)
    if (!isCurrent(grid)) return
    if (a.mode !== b.mode) {
      a = light(before)
      b = light(after)
    }
    mode = a.mode
    const best = new Chess(before).move(a.best),
      reply = over ? null : new Chess(after).move(b.best)
    let loss = moveLoss(a.score, b.score),
      same = played.lan === best.lan
    const verdict = classifyLoss(loss, same || g.isCheckmate())
    ratings.push(verdict.isBest)
    if (verdict.isBest) {
      const feedback = reason(before, played)
      const lead = friendly ? 'Отличный ход!' : 'Точный ход.'
      comment(played.san + ' · ' + lead + ' ' + feedback, 'good', '', lead + ' ' + feedback)
    } else {
      const why = risk(before, played, after, reply)
      const lead =
        loss < 30
          ? 'Можно точнее.'
          : loss < 100
            ? 'Неточность.'
            : loss < 300
              ? 'Ошибка.'
              : 'Серьёзная ошибка.'
      const tip =
        (friendly ? 'Попробуй ' : 'Лучше было ') + suggest(best) + '. ' + reason(before, best)
      comment(
        played.san + ' · ' + lead + ' ' + why,
        verdict.type,
        tip,
        lead + ' ' + why + ' ' + tip,
      )
      review = { fen: before, played, best, text: lastNote.text, tip }
    }
    variation(before, a)
    if (reply) {
      let response = reply
      if (!reply.san.endsWith('#') && b.mode === 'Stockfish 18') {
        waiting = 'Соперник думает…'
        const cpu = await new Promise((resolve) =>
          calculate(g, LEVELS[i + 1].offlineLevel, (m, fallback) => resolve(fallback ? null : m)),
        )
        if (!isCurrent(grid)) return
        if (cpu) response = cpu
      }
      g.move(response.lan)
    }
    if (g.isGameOver()) {
      const end = g.isCheckmate()
        ? g.turn() === 'b'
          ? 'Мат! Ты победил.'
          : 'Мат. Победили чёрные.'
        : 'Ничья.'
      lastNote.text = end + ' ' + lastNote.text
      lastNote.speech = end + ' ' + lastNote.speech
    }
    busy = false
    announce()
  }
  function pick(sq) {
    if (busy || g.isGameOver()) return
    let candidates = selected
      ? g.moves({ square: selected, verbose: true }).filter((m) => m.to === sq)
      : []
    if (candidates.length > 1) {
      screen('Превращение пешки')
      candidates.forEach((m) => action(m.san, () => commit(m)))
      action('Назад', show)
      return
    }
    if (candidates.length) return commit(candidates[0])
    if (help && sq === help.from && selected === sq) return
    selected = selected !== sq && g.get(sq)?.color === 'w' ? sq : ''
    help = null
    show()
  }
  function show() {
    let end = g.isGameOver()
    screen(
      'Игра с тренером',
      busy
        ? waiting
        : end
          ? 'Тренировка завершена'
          : (g.inCheck() ? 'Шах · ' : '') +
            'Ход белых' +
            (g.history().length ? '   ·   ' + g.history().slice(-2).join('  ') : ''),
    )
    panel.classList.add('training')
    let grid = board(g, selected, pick)
    if (help) arrow(grid, help)
    if (busy) {
      add('div', waiting).className = 'status'
      return grid
    }
    coachCard()
    let tools = add('div')
    tools.className = 'toolrow controls'
    if (!end) add('button', 'Подсказка', hint, tools)
    if (g.history().length)
      add(
        'button',
        'Вернуть ход',
        () => {
          undo()
          comment('Ход отменён. Попробуй снова.')
          announce()
        },
        tools,
      )
    add('button', 'Доска', () => palettes(show), tools)
    if (end) action('Ещё партия', () => training(i, coach))
    action('Выбрать тренера', trainers)
    return grid
  }
  if (ведущий.кто) ведущий.показат(ТРЕНЕРЫ[i ? 1 : 0])
  comment(ТРЕНЕРЫ[i ? 1 : 0].привет)
  announce()
}
function trainers() {
  stopVoice()
  if (ведущий.кто && ведущий.показат(хозяин('Тренер')))
    ведущий.сказат(
      'Выбери тренера: я подсказываю мягко, а Павел разбирает строго.',
      'info',
      'привет',
    )
  screen('Игра с тренером', 'Разбор каждого хода · Подсказки на доске')
  panel.classList.add('academy')
  banner('Тренировочный зал', 'Ход, совет и возможность переиграть')
  for (let [i, coach] of COACHES.entries()) {
    let b = action('', () => training(i, coach))
    b.className = 'row coachChoice'
    let image = add('img', '', null, b)
    image.src = portraits[i ? 3 : 0]
    let txt = add('div', '', null, b)
    add('strong', coach.name, null, txt)
    add('em', i ? 'Строгий разбор и оценка позиции' : 'Мягкие подсказки и поддержка', null, txt)
    add('span', '›', null, b)
  }
  add(
    'p',
    'Выбери тренера, чтобы услышать приветствие. Громкость регулируется на устройстве. Точность показывает долю ходов, совпавших с лучшим или потерявших не более 0,1 пешки.',
  )
  action('‹  Играть', lounge)
}

import { controls, gestures } from './club.js'
import { connection } from './link.js'
import { friendsInHall } from './school.js'
elvesReady = await models
if (elvesReady) {
  chars.push(...extraChars)
  limbs.push(...extraLimbs)
} else {
  roster.lastChild.disabled = true
  roster.lastChild.textContent = 'Эльфы · нет связи'
}
const net = connection()
if (net.avatar != null) choose(net.avatar)
let state,
  netView = null,
  sendQueue = Promise.resolve(),
  started = false,
  syncedAt = 0,
  failNote = '',
  queued = 0,
  liveSelected = '',
  seenEvents = 0
const me = () => state?.users.find((u) => u.id === state.me),
  who = (id) => state?.users.find((u) => u.id === id)
const nick = (id) => who(id)?.name || 'Игрок',
  wall = () => (state ? state.now + (performance.now() - syncedAt) : Date.now())
const arc = newGames(
  net,
  send,
  wall,
  unlock,
  (k, спутник) => (k === 'air' ? soloFlight(спутник) : soloDrive(k, спутник)),
  nick,
  !!r.draw,
)
if (net.online || r.draw) {
  const joinGames = add(
    'button',
    net.online ? 'Играть вместе' : 'Мини-игры',
    () => arc.choose(),
    hud,
  )
  joinGames.id = 'together'
}
import { notices } from './notices.js'
const post = notices({ net, send, arc, unlock })
import { звукПулт } from './голос.js'
const sounds = звукПулт(net, post.dock, () => state)
const socialButton = add('button', net.online ? 'Друзья' : 'Люди', () => friends(), hud)
socialButton.id = 'people'
const signal = add('button', '', () => visit(inbox), hud)
signal.id = 'signal'
signal.hidden = true
const noticeLink = add('button', '', () => {}, $('bar'))
noticeLink.id = 'noticeLink'
noticeLink.hidden = true
$('close').before(noticeLink)
const menuName = add('input', '', null, $('deck'))
menuName.id = 'nickname'
menuName.maxLength = 18
menuName.placeholder = 'Твой ник во дворце'
menuName.setAttribute('aria-label', 'Твой ник')
$('cards').after(menuName)
if (!net.child && !net.hosted) menuName.value = readPref('clubNick', '')
if (net.child) choose(3)
import { account } from './account.js'
account(
  net,
  enter,
  menuName,
  connect,
  me,
  start,
  () => failNote,
  () => chosen,
)
if (r.draw)
  $('hint').textContent =
    'WebGL 2 выключен. Доступен облегчённый вид сверху. Для 3D открой игру в браузере с аппаратным ускорением.'
function alertUser(msg) {
  const a = panel.open ? panel : hud
  let node = a.querySelector('.alert') || add('div', '', null, a)
  node.className = 'alert'
  node.textContent = msg
  clearTimeout(node.hide)
  node.hide = setTimeout(() => node.remove(), 3200)
}
function visit(fn) {
  if (!state) {
    if (!net.hosted && !net.child && !started) {
      started = true
      const club = net.sync({ op: 'join', name: menuName.value })
      acceptState(club)
    } else {
      if (!panel.open) {
        unlock()
        active = rooms[6]
        panel.showModal()
      }
      screen('Вход в комнату', 'Подключаем игроков…')
      const anchor = content.firstChild
      connect().then(() => {
        if (!panel.open || !anchor.isConnected) return
        if (state) visit(fn)
        else {
          screen('Не удалось войти', failNote || 'Проверь, открыта ли главная вкладка.')
          action('Повторить подключение', () => visit(fn))
          action('Играть на этом устройстве', lounge)
        }
      })
      return
    }
  }
  if (!panel.open) {
    unlock()
    active = rooms[6]
    panel.showModal()
  }
  fn()
}
function acceptState(view) {
  const old = state,
    prev = me()?.table
  state = view
  syncedAt = performance.now()
  failNote = ''
  if (old && net.награды)
    for (const g of view.games) {
      if (!g.end || (g.w !== view.me && g.b !== view.me)) continue
      const прежняя = old.games.find((о) => о.id === g.id)
      if (!прежняя || прежняя.end) continue
      const итог = исходПартии(g.end, g.w === view.me)
      if (итог)
        наградит({
          ключ: 'зал:' + g.id + ':' + (g.since || ''),
          режим: g.public ? 'online' : 'friend',
          итог,
          позиция: g.fen || '',
          цвет: g.w === view.me ? 'white' : 'black',
          соперник:
            view.users.find((и) => и.id === (g.w === view.me ? g.b : g.w))?.name || 'Соперник',
        })
    }
  if (!old) {
    const p = me()
    if (p.id !== 1 && (playing || net.online) && x === 0 && y === -11) {
      x = ((p.id % 5) - 2) * 1.88
      y = -6.45
      face = 0
      yaw = pi
    }
  }
  arc.sync(view)
  post.update(view)
  sounds.update()
  socialButton.textContent = net.online
    ? 'Друзья' + (totalUnread() ? ' ✉ ' + totalUnread() : '')
    : 'Люди · ' + (state.users.filter((u) => u.online).length + 5)
  const unread = state.events.filter((e) => e.id > seenEvents)
  const waiting =
    (state.arcadeInvites?.length || 0) +
    state.invites.filter((q) => q.to === state.me).length +
    state.requests.length +
    requests().length
  const table = me().table
  signal.hidden = !(table || unread.length || waiting)
  signal.textContent = table
    ? '♟ К партии'
    : waiting
      ? 'Заявки · ' + waiting
      : 'События · ' + unread.length
  signal.onclick = () => visit(() => (table ? live(table) : waiting ? inbox() : notifications()))
  noticeLink.hidden = !(waiting || unread.length) || !!table || panel.classList.contains('match')
  noticeLink.textContent = waiting ? 'Входящие · ' + waiting : 'События · ' + unread.length
  noticeLink.onclick = () => (waiting ? inbox() : notifications())
  if (table && prev !== table) {
    liveSelected = ''
    visit(() => live(table))
    return
  }
  if (prev && !table) {
    let g = state.games.find((g) => g.id === prev)
    if (g?.end && g.moves.length) {
      historyLog.unshift(g.moves)
      historyLog = historyLog.slice(0, 12)
      save()
    }
  }
  if (panel.open && netView) netView()
}
function send(action = {}, quiet = false) {
  queued++
  const job = sendQueue
    .then(async () => {
      let req = { air: sharedFlight, car: sharedCar, ...action }
      if (playing || (net.online && action.op === 'join'))
        req.pos = { x, y, z: z + jump, face, avatar: chosen }
      else if (state) req.pos = { x: me().x, y: me().y, z: me().z, face: me().face, avatar: chosen }
      try {
        let data = await net.call(req)
        acceptState(data)
        return true
      } catch (e) {
        if (!quiet || failNote !== e.message) alertUser(e.message)
        arc.error(e.message)
        failNote = e.message
        if (quiet) socialButton.textContent = 'Связь…'
        return false
      }
    })
    .finally(() => queued--)
  sendQueue = job.catch(() => {})
  return job
}
function connect() {
  if (started) return sendQueue
  started = true
  return send({ op: 'join', name: menuName.value }).then((ok) => {
    if (!ok) started = false
  })
}
net.pose = () =>
  playing || sharedFlight || sharedCar
    ? {
        pos: playing
          ? { x, y, z: z + jump, face, avatar: chosen }
          : state && me()
            ? { x: me().x, y: me().y, z: me().z, face: me().face, avatar: chosen }
            : null,
        air: sharedFlight,
        car: sharedCar,
      }
    : null
let lastSync = 0
setInterval(() => {
  if (!state || queued) return
  const delta = performance.now() - lastSync
  if (
    delta <
    (document.hidden ? 1250 : sharedFlight || sharedCar ? 75 : playing && moving ? 240 : 420)
  )
    return
  lastSync = performance.now()
  send({}, true)
}, 90)
function lobby(title, desc) {
  screen(title, desc)
  panel.classList.add('clubUI')
}
function watchChanges(value, draw) {
  let stamp = JSON.stringify(value())
  netView = () => {
    let next = JSON.stringify(value())
    if (next !== stamp) {
      stamp = next
      draw()
    }
  }
}
const nav = (parent = content) => {
  let o = add('div', '', null, parent)
  o.className = 'toolrow'
  return o
}
function personRow(p, sub, click) {
  let b = add('button', '', click || (() => person(p.id)))
  b.className = 'row member'
  let img = add('img', '', null, b)
  img.src = portraits[p.avatar]
  let names = add('div', '', null, b)
  add('strong', p.name, null, names)
  add(
    'em',
    sub || (!p.online ? 'Вышел' : p.table ? 'За столом' : p.status || 'Во дворце'),
    null,
    names,
  )
  add('b', '›', null, b)
  return b
}
const schoolItems = () => net.school?.items || []
const requests = () => schoolItems().filter((c) => c.status === 'incoming')
const totalUnread = () => schoolItems().reduce((n, c) => n + c.unread, 0)
function schoolPage(title, path) {
  const link = add('a', title + '  ↗')
  link.href = path
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.className = 'schoolLink'
  return link
}
function schoolSections() {
  lobby('Разделы школы', 'Откроются в отдельной вкладке. Дворец останется открытым.')
  for (const [title, path] of [
    ['Мой профиль', '/profile'],
    ['Друзья и поиск игроков', '/friends'],
    ['Магазин школы', '/shop'],
    ['Онлайн-шахматы', '/online'],
    ['Турниры', '/tournaments'],
    ['Заочные партии', '/daily'],
    ['Рейтинг школы', '/leaderboard'],
    ['Национальный рейтинг', '/national-rating'],
    ['Анализ партий', '/analysis'],
    ['Обучение', '/learn'],
    ['Тренировка', '/train'],
    ['Шахматы 960', '/chess960'],
  ])
    schoolPage(title, path)
  action('‹  К играм', lounge)
}
async function editFriend(uid, op) {
  try {
    const changed = await net.school.change(uid, op)
    if (panel.open) netView?.()
    alertUser(
      changed
        ? { request: 'Заявка отправлена', accept: 'Теперь вы друзья', decline: 'Заявка отклонена' }[
            op
          ]
        : 'Список уже изменился. Проверь заявки.',
    )
  } catch {
    alertUser('Не удалось обновить заявку. Проверь соединение и попробуй снова.')
  }
}
function schoolActions(uid) {
  const c = net.school.get(uid)
  if (c?.status === 'friend') {
    action('Написать' + (c.unread ? ' · ' + c.unread : ''), () => schoolChat(uid))
    add('p', '✓ Друг из школы')
  } else if (c?.status === 'incoming') {
    const bar = nav()
    add('button', 'Принять заявку', () => editFriend(uid, 'accept'), bar)
    add('button', 'Отклонить', () => editFriend(uid, 'decline'), bar)
  } else if (c?.status === 'outgoing') add('p', 'Заявка отправлена')
  else if (net.school.loading) add('p', 'Проверяем список друзей…')
  else if (net.school.error) action('Повторить загрузку друзей', () => net.school.refresh(true))
  else action('Добавить в друзья', () => editFriend(uid, 'request'))
}
function schoolContact(uid) {
  const c = net.school.get(uid)
  if (!c) return people('Мои друзья')
  const player = state.users.find((p) => p.uid === uid && p.online)
  if (player) return person(player.id)
  lobby(c.name, 'Сейчас вне дворца · Эло ' + (c.elo ?? '—'))
  schoolActions(uid)
  action('Скопировать ссылку во дворец', copyPalace)
  add(
    'p',
    'Когда друг войдёт во дворец, здесь появятся приглашения в шахматы, гонки и воздушный бой.',
  )
  action('‹  Мои друзья', () => people('Мои друзья'))
  watchChanges(
    () => [net.school.version, state.users.some((p) => p.uid === uid && p.online)],
    () => schoolContact(uid),
  )
}
function schoolChat(uid) {
  const friend = net.school.get(uid)
  if (friend?.status !== 'friend') return people('Мои друзья')
  lobby(friend.name, 'Личные сообщения школы · Последние 50 сообщений')
  const box = add('div', 'Загрузка…')
  box.className = 'bubblebox'
  box.setAttribute('role', 'log')
  const form = add('form')
  const field = add('input', '', null, form)
  field.placeholder = 'Напиши сообщение'
  field.maxLength = 240
  field.setAttribute('aria-label', field.placeholder)
  const submit = add('button', 'Отправить', null, form)
  const here = () => panel.open && box.isConnected && net.school.get(uid)?.status === 'friend'
  let run = 0,
    last
  async function draw() {
    if (!here() || document.hidden) return
    const token = ++run
    try {
      const messages = await net.school.messages(uid)
      if (token !== run || !here() || document.hidden) return
      const key = JSON.stringify(messages.map((m) => m.id))
      if (last !== key) {
        const bottom =
          last === undefined || box.scrollHeight - box.scrollTop - box.clientHeight < 60
        box.replaceChildren()
        for (const msg of messages) {
          const bubble = add('div', '', null, box)
          bubble.className = msg.mine ? 'outgoing' : 'incoming'
          const invite = /^\[INVITE:([A-Z0-9]{6})\]$/.exec(msg.text)
          if (invite && !msg.mine) {
            const link = add('a', 'Открыть приглашение в шахматы ↗', null, bubble)
            link.href = '/invite/' + invite[1]
            link.rel = 'noopener noreferrer'
            link.target = '_blank'
            link.style.color = 'inherit'
          } else bubble.textContent = invite ? 'Приглашение в шахматы отправлено' : msg.text
        }
        if (!messages.length) add('p', 'Здесь появится ваша переписка из школы.', null, box)
        if (bottom) box.scrollTop = box.scrollHeight
        last = key
      }
      const ids = messages.filter((m) => !m.mine && !m.read).map((m) => m.id)
      if (ids.length) await net.school.markRead(uid, ids)
    } catch {
      if (!here() || token !== run) return
      if (last === undefined) box.textContent = 'Не удалось загрузить переписку.'
      else alertUser('Не удалось обновить переписку')
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    const text = field.value
    if (!text.trim() || submit.disabled || !here()) return
    submit.disabled = true
    try {
      await net.school.write(uid, text)
      post.clear('dm' + uid)
      if (field.value === text) field.value = ''
      await draw()
      if (here()) box.scrollTop = box.scrollHeight
    } catch {
      if (here()) alertUser('Сообщение не отправлено. Попробуй ещё раз.')
    } finally {
      submit.disabled = false
      if (here()) field.focus()
    }
  }
  action('Вставить ссылку во дворец', () => {
    const draft = (field.value + ' ' + location.origin + '/palace').trim()
    if (draft.length > 240) return alertUser('Сократи текст, чтобы добавить ссылку')
    field.value = draft
    field.focus()
  })
  action('Обновить переписку', draw)
  action('‹  К другу', () => schoolContact(uid))
  draw()
  watchChanges(
    () => [net.school.mail, net.school.version, document.hidden],
    () => (here() ? draw() : people('Мои друзья')),
  )
}
async function copyPalace() {
  const url = location.origin + '/palace'
  try {
    await navigator.clipboard.writeText(url)
    alertUser('Ссылка скопирована')
  } catch {
    prompt('Ссылка на дворец', url)
  }
}

function people(tab = 'Здесь', search = '') {
  const school = net.school
  if (school) school.refresh()

  lobby(
    'Люди во дворце',
    net.mode + '  ·  ' + (state.users.filter((u) => u.online).length + жители.length) + ' в зале',
  )
  const head = nav()
  add('button', 'Мой профиль', myself, head)
  add(
    'button',
    'Заявки · ' +
      (requests().length +
        state.requests.length +
        (state.arcadeInvites?.length || 0) +
        state.invites.filter((v) => v.to === state.me).length),
    inbox,
    head,
  )
  add('button', 'События', notifications, head)
  const bar = nav()
  for (let t of ['Здесь', 'Мои друзья', 'Играют'])
    add('button', t, () => (t === 'Играют' ? tables() : people(t)), bar).classList.toggle(
      'chosen',
      tab === t,
    )
  const input = add('input')
  input.type = 'search'
  input.placeholder = 'Поиск по нику'
  input.value = search
  input.maxLength = 50
  input.setAttribute('aria-label', 'Поиск по нику')
  if (!net.online && !net.hosted && !net.child) {
    add('p', 'Ты играешь без сети. Чтобы увидеть друзей школы, войди в общий зал.')
    schoolPage('Войти в общий зал', '/palace')
  }
  const list = add('div')
  list.className = 'clubList'
  function render() {
    list.replaceChildren()
    if (school && tab === 'Мои друзья') {
      const items = friendsInHall(school.items, state.users, input.value)
      if (school.loading) add('p', 'Загрузка друзей школы…', null, list)
      else if (school.error) {
        add('p', 'Не удалось обновить список друзей.', null, list)
        add('button', 'Повторить', () => school.refresh(true), list)
      } else if (!items.length)
        add(
          'p',
          input.value.trim()
            ? 'Нет совпадений'
            : 'Здесь появятся принятые друзья школы. Выбери игрока в зале или открой поиск по школе.',
          null,
          list,
        )
      for (const c of items) {
        const player = c.player
        const status = player
          ? player.table
            ? 'За столом'
            : 'В зале · этаж ' + (Math.floor(player.z / 8) + 1)
          : 'Вне дворца'
        const b = add('button', '', () => schoolContact(c.uid), list)
        b.className = 'row member'
        if (player) add('img', '', null, b).src = portraits[player.avatar]
        else add('span', Array.from(c.name)[0].toUpperCase(), null, b).className = 'schoolInitial'
        const labels = add('div', '', null, b)
        add('strong', c.name, null, labels)
        add('em', status + ' · Эло ' + (c.elo ?? '—'), null, labels).className = player
          ? 'present'
          : ''
        add('b', c.unread ? '✉ ' + c.unread : '›', null, b)
      }
      return
    }
    const items = [...state.users, ...(tab === 'Здесь' ? жители : [])].filter(
      (p) =>
        p.id !== state.me &&
        (tab === 'Здесь' ? p.online : state.friends.includes(p.id)) &&
        p.name.toLowerCase().includes(input.value.trim().toLowerCase()),
    )
    if (!items.length)
      add(
        'p',
        input.value
          ? 'Нет совпадений'
          : tab === 'Здесь'
            ? 'Ты первый в этом зале. Позови второго игрока.'
            : 'Открой карточку игрока и нажми «Добавить в друзья».',
        null,
        list,
      )
    for (let p of items) {
      let b = personRow(
        p,
        (p.online ? (p.table ? 'За столом' : 'Этаж ' + (Math.floor(p.z / 8) + 1)) : 'Вышел') +
          ' · ' +
          (p.emote || p.status),
        p.житель ? () => житель(p) : null,
      )
      list.append(b)
    }
  }
  input.oninput = render
  render()
  action('Смотреть партии', tables)
  if (net.online) {
    schoolPage('Найти друзей в школе', '/friends?tab=search')
    action('Скопировать ссылку для друга', copyPalace)
    action('Обновить друзей', () => school.refresh(true))
  } else if (!net.child)
    action('Открыть вторую вкладку', () => {
      if (!net.second()) alertUser('Разреши открытие вкладки для игры')
    })
  add(
    'p',
    net.online
      ? '«Здесь» показывает игроков в зале. В «Моих друзьях» видны и те, кто ещё не зашёл. Для совместной игры войдите с разных аккаунтов школы.'
      : net.hosted
        ? 'Чтобы войти с другого устройства в этой сети, открой на нём ссылку из окна сервера.'
        : net.child
          ? 'Главная вкладка должна оставаться открытой.'
          : 'Для игры на одном компьютере оставь первую вкладку открытой. Вторая получит своего персонажа.',
  )
  action('Вдвоём на одном экране', () => chess('Вдвоём'))
  action('‹  В клуб', lounge)
  watchChanges(
    () => [
      state.users.map((p) => [
        p.id,
        p.name,
        p.avatar,
        p.status,
        p.emote,
        p.online,
        p.table,
        Math.floor(p.z / 8),
      ]),
      school?.version,
      state.friends,
      state.requests,
      state.invites,
    ],
    () => {
      const focus = document.activeElement === input,
        start = input.selectionStart,
        end = input.selectionEnd,
        scroll = panel.scrollTop
      people(tab, input.value)
      const next = content.querySelector('input[type=search]')
      if (focus && next) {
        next.focus({ preventScroll: true })
        next.setSelectionRange(start, end)
      }
      panel.scrollTop = scroll
    },
  )
}
function myself() {
  const u = me()
  lobby('Мой профиль', net.online ? net.mode : 'Гостевая сессия · ' + net.mode)
  schoolPage('Профиль школы', '/profile')
  personRow(u, 'Уровень 1 · Эло ' + (u.elo ?? '—'), () => {
    panel.close()
    $('profile').click()
  })
  if (net.награды) {
    const сводка = add('div')
    сводка.className = 'профилСводка'
    add('p', 'Загружаем профиль школы…', null, сводка)
    net.награды
      .профил()
      .then((п) => {
        if (!сводка.isConnected) return
        сводка.replaceChildren()
        if (!п) return add('p', 'Войди в аккаунт школы, чтобы видеть Эло и коины.', null, сводка)
        for (const [подпис, значение] of [
          ['Эло', п.эло],
          ['Рейтинг задач', п.задачи],
          ['Коины', п.коины + ' 🪙'],
          ['Партий', п.партий],
          ['Побед', п.побед],
          ['Поражений', п.поражений],
          ['Ничьих', п.ничьих],
          ['Звание', п.звание],
        ]) {
          const ячейка = add('div', '', null, сводка)
          add('b', String(значение), null, ячейка)
          add('span', подпис, null, ячейка)
        }
        if (!п.магазин)
          add('p', '🔒 Покупки в магазине открывает администратор школы.', null, сводка)
      })
      .catch(() => {
        if (сводка.isConnected) сводка.textContent = 'Не удалось загрузить профиль школы.'
      })
  }
  let name = add('input')
  name.value = u.name
  name.readOnly = !!net.online
  name.maxLength = 18
  name.placeholder = 'Ник'
  let status = add('input')
  status.value = u.status
  status.maxLength = 42
  status.placeholder = 'Статус над персонажем'
  action('Сохранить профиль', async () => {
    if (await send({ op: 'name', name: name.value, status: status.value })) {
      menuName.value = me().name
      if (!net.child) pref('clubNick', me().name)
      people()
    }
  })
  add('p', 'Решено задач · ' + solved + '      Монеты · ' + saved.size + ' / 20')
  action('Мои партии', archive)
  action('Сменить персонажа', () => {
    panel.close()
    $('profile').click()
  })
  add('h3', 'Эмоции')
  const em = nav()
  for (let text of gestures)
    add(
      'button',
      text,
      () => {
        send({ op: 'gesture', text })
        panel.close()
      },
      em,
    )
  for (let u of state.blocked)
    action('Разблокировать · ' + u.name, async () => {
      await send({ op: 'unblock', to: u.id })
      myself()
    })
  action('‹  Люди', () => people())
}
function person(id) {
  const p = who(id)
  if (!p) return people()
  if (p.id === state.me) return myself()
  lobby(
    'Карточка игрока',
    p.online
      ? p.table
        ? 'Играет за столом'
        : 'В зале · этаж ' + (Math.floor(p.z / 8) + 1)
      : 'Вышел из зала',
  )
  const box = add('div')
  box.className = 'personHero'
  add('img', '', null, box).src = portraits[p.avatar]
  const txt = add('div', '', null, box)
  add('strong', p.name, null, txt)
  add('div', p.status, null, txt)
  add('small', 'Ур. 1  ·  Эло ' + (p.elo ?? '—'), null, txt)
  if (p.table && state.games.some((g) => g.id === p.table))
    action('Смотреть партию', () => live(p.table))
  else if (p.online && !p.table && !me().table) action('Пригласить играть', () => invite(id))
  else if (p.table) add('p', 'Стол закрыт для зрителей')
  if (net.online && p.online && !p.table && !me().table)
    action('Позвать в бой или гонку', () => arc.choose(null, id))
  if (net.school && p.uid) {
    schoolActions(p.uid)
    if (p.online && net.school.get(p.uid)?.status === 'friend')
      action('Голос · только этому другу', () => {
        panel.close()
        sounds.friend(p.uid)
      })
    action(
      net.school.get(p.uid)?.status === 'friend' ? 'Временный чат зала' : 'Написать в чате зала',
      () => chat(id),
    )
    action('‹  Мои друзья', () => people('Мои друзья'))
  } else {
    action('Написать', () => chat(id))
    if (state.requests.includes(id)) action('Принять заявку', () => send({ op: 'friend', to: id }))
    else if (!state.friends.includes(id) && !p.asked)
      action('Добавить в друзья', () => send({ op: 'friend', to: id }))
    else add('p', p.asked ? 'Заявка отправлена' : '✓ Уже в друзьях')
  }
  if (p.online) {
    let bar = nav()
    for (let text of gestures)
      add(
        'button',
        text,
        () => {
          send({ op: 'gesture', text, to: id })
          panel.close()
        },
        bar,
      )
  }
  action('‹  Люди', () => people())
  action(net.online ? 'Заблокировать в зале' : 'Заблокировать', () => {
    lobby(
      'Заблокировать игрока?',
      p.name +
        ' не сможет писать в чате зала и звать за стол. Текущая партия продолжится.' +
        (net.online ? ' Дружба и личные сообщения школы сохранятся.' : ''),
    )
    action('Подтвердить', async () => {
      await send({ op: 'block', to: id })
      people()
    })
    action('Отмена', () => person(id))
  })
  watchChanges(
    () => [
      net.school?.version,
      who(id)?.table,
      who(id)?.asked,
      who(id)?.online,
      state.requests,
      state.friends,
    ],
    () => person(id),
  )
}
function chat(id) {
  const p = who(id)
  if (!p) return people()
  lobby(p.name, 'Личные сообщения · Не отправляй контакты и пароли')
  let box = add('div')
  box.className = 'bubblebox'
  box.setAttribute('role', 'log')
  const list = () => state.chat.filter((m) => m.from === id || m.to === id)
  function draw() {
    box.replaceChildren()
    for (let m of list()) {
      let b = add('div', m.text, null, box)
      b.className = m.from === state.me ? 'outgoing' : 'incoming'
    }
    if (!box.childElementCount)
      add('p', 'Начни разговор. Например, предложи партию на пять минут.', null, box)
    box.scrollTop = box.scrollHeight
  }
  draw()
  const form = add('form')
  const input = add('input', '', null, form)
  input.placeholder = 'Напиши сообщение'
  input.maxLength = 240
  let submit = add('button', 'Отправить', null, form)
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (!input.value.trim()) return
    submit.disabled = true
    if (await send({ op: 'chat', text: input.value, to: id })) input.value = ''
    submit.disabled = false
    input.focus()
  }
  if (p.online && !p.table && !me().table) action('Пригласить играть', () => invite(id))
  action('‹  К игроку', () => person(id))
  watchChanges(
    () => [list().at(-1)?.id, !!who(id)],
    () => (who(id) ? draw() : people()),
  )
}
function invite(id, tc = '5+0', open = true) {
  if (!who(id)) return people()
  lobby('Вызов на партию', 'Соперник · ' + nick(id))
  add('h3', 'Время на партию')
  let times = nav()
  for (let t of controls)
    add('button', t, () => invite(id, t, open), times).classList.toggle('chosen', tc === t)
  add('h3', 'Кто может смотреть')
  let privacy = nav()
  for (let [label, yes] of [
    ['Все в зале', true],
    ['Только мы', false],
  ])
    add('button', label, () => invite(id, tc, yes), privacy).classList.toggle(
      'chosen',
      open === yes,
    )
  add('p', 'Приглашение действует 90 секунд. Белыми играет тот, кто пригласил.')
  action('Отправить приглашение', async () => {
    if (await send({ op: 'invite', to: id, tc, public: open })) inbox()
  })
  action('Отмена', () => person(id))
}
function inbox() {
  lobby(
    'Заявки и вызовы',
    net.school ? 'Друзья школы и приглашения во дворце' : 'Все приглашения этой комнаты',
  )
  for (const c of requests()) {
    add('h3', c.name + ' хочет дружить')
    const bar = nav()
    add('button', 'Принять', () => editFriend(c.uid, 'accept'), bar)
    add('button', 'Отклонить', () => editFriend(c.uid, 'decline'), bar)
  }
  for (const c of schoolItems().filter((c) => c.status === 'outgoing'))
    add('p', 'Заявка отправлена · ' + c.name)
  if (net.school?.error) action('Повторить загрузку заявок', () => net.school.refresh(true))
  for (const v of state.arcadeInvites || []) {
    add('h3', modes[v.mode] + ' · ' + nick(v.host))
    let bar = nav()
    add('button', 'Войти в комнату', () => arc.act('join', { code: v.code }), bar)
    add('button', 'Отклонить', () => arc.act('decline', { code: v.code }), bar)
  }
  for (let v of state.invites) {
    let incoming = v.to === state.me,
      id = incoming ? v.from : v.to
    add('h3', nick(id) + '  ·  ' + v.tc)
    add(
      'p',
      (incoming ? 'Вызывает тебя' : 'Ждём ответа') +
        ' · ' +
        (v.public ? 'Открытый стол' : 'Без зрителей'),
    )
    let bar = nav()
    if (incoming) add('button', 'Играть', () => send({ op: 'accept', to: id, inv: v.id }), bar)
    add(
      'button',
      incoming ? 'Отклонить' : 'Отменить вызов',
      () => send({ op: incoming ? 'decline' : 'cancel', to: id, inv: v.id }),
      bar,
    )
  }
  for (let id of state.requests) {
    add('h3', nick(id) + ' хочет дружить')
    let bar = nav()
    add('button', 'Принять', () => send({ op: 'friend', to: id }), bar)
    add('button', 'Отклонить', () => send({ op: 'reject', to: id }), bar)
  }
  if (
    !net.school?.loading &&
    !net.school?.error &&
    !requests().length &&
    !state.arcadeInvites?.length &&
    !state.invites.length &&
    !state.requests.length
  )
    add('p', 'Новых заявок нет')
  action('Мои друзья', () => people('Мои друзья'))
  action('‹  Все игроки', () => people())
  watchChanges(
    () => [net.school?.version, state.requests, state.invites, state.arcadeInvites],
    inbox,
  )
}
function notifications() {
  lobby('События', 'Приглашения, сообщения и партии')
  seenEvents = state.events[0]?.id || 0
  for (let e of state.events)
    action(e.text, () => {
      if (e.table && state.games.some((g) => g.id === e.table)) live(e.table)
      else if (e.kind === 'request') inbox()
      else if (e.kind === 'chat') chat(e.from)
      else if (who(e.from)) person(e.from)
      else people()
    })
  if (!state.events.length) add('p', 'Пока нет новых событий')
  else
    action('Очистить события', async () => {
      await send({ op: 'clear' })
      notifications()
    })
  action('‹  Люди', () => people())
  watchChanges(() => state.events, notifications)
}
function tables() {
  lobby('Партии в зале', 'Открытые столы · зрители не могут делать ходы')
  let rows = state.games.filter((g) => !g.end)
  for (let g of rows) action(g.names.join('  ·  ') + '   /   ' + g.tc + '   ›', () => live(g.id))
  if (!rows.length)
    add('p', 'Сейчас нет открытых партий. Можно пригласить игрока или посмотреть пример.')
  action('Позвать соперника', () => people())
  action('Посмотреть учебную запись', watchDemo)
  action('Архив на устройстве', archive)
  watchChanges(() => state.games.map((g) => [g.id, g.end]), tables)
}
function live(id) {
  const find = () => state.games.find((g) => g.id === id),
    game = find()
  if (!game) return tables()
  let seat = game.w === state.me ? 'w' : game.b === state.me ? 'b' : ''
  const chess = new Chess(game.fen),
    myTurn = seat === chess.turn() && !game.end
  const status =
    game.end ||
    (seat
      ? myTurn
        ? 'Твой ход'
        : 'Ход соперника'
      : 'Ты зритель · ' + (chess.turn() === 'w' ? 'Ход белых' : 'Ход чёрных'))
  screen(
    seat ? 'За столом' : 'Смотрим партию',
    status + (chess.inCheck() && !game.end ? ' · Шах' : ''),
  )
  panel.classList.add('liveUI', 'training')
  const grid = board(chess, liveSelected, myTurn ? click : null, seat === 'b')
  if (theme === BOARD_THEMES[0])
    Array.from(grid.children).forEach((el, i) => {
      el.style.backgroundColor = ((i >> 3) + i) % 2 ? '#286049' : '#fff1cb'
    })
  if (game.moves.length) {
    const trail = new Chess()
    for (let m of game.moves) trail.move(m)
    const last = trail.history({ verbose: true }).at(-1)
    for (let u of [last.from, last.to])
      grid.querySelector('[aria-label="' + u + '"]').classList.add('recent')
  }
  for (let b of grid.querySelectorAll('button')) if (!myTurn) b.disabled = true
  for (let color of seat === 'b' ? ['w', 'b'] : ['b', 'w']) {
    let row = add('div')
    row.className = 'clockrow' + (color === chess.turn() && !game.end ? ' turn' : '')
    let img = add('img', '', null, row)
    img.src = portraits[who(game[color])?.avatar || 0]
    let name = add('div', game.names[color === 'w' ? 0 : 1], null, row)
    add('small', color === 'w' ? 'Белые' : 'Чёрные', null, name)
    let clock = add('b', '', null, row)
    const update = () => {
      if (!clock.isConnected) return
      let g = find()
      if (!g) return
      let t = (g.end ? g.finished : wall()) - g.since
      clock.textContent = g.limit
        ? clockLabel(g.time[color] - (color === chess.turn() ? t : 0))
        : '∞'
      setTimeout(update, 220)
    }
    update()
  }
  add('div', game.moves.slice(-8).join('  ') || 'Начальная позиция').className = 'movesline'
  const tools = nav()
  if (seat && !game.end) {
    if (game.draw && game.draw !== state.me) {
      add('button', 'Принять ничью', () => send({ op: 'draw', table: id }), tools)
      add('button', 'Отказаться', () => send({ op: 'noDraw', table: id }), tools)
    } else
      add(
        'button',
        game.draw ? 'Ничья предложена' : 'Ничья',
        () => send({ op: 'draw', table: id }),
        tools,
      ).disabled = !!game.draw
    add(
      'button',
      'Сдаться',
      () => {
        tools.replaceChildren()
        add('button', 'Подтвердить сдачу', () => send({ op: 'resign', table: id }), tools)
        add('button', 'Нет', () => live(id), tools)
      },
      tools,
    )
    add('p', 'Часы идут и в зале. Вернуться можно кнопкой «К партии».')
  } else {
    if (game.end && seat)
      action('Реванш', () => invite(seat === 'w' ? game.b : game.w, game.tc, game.public))
    action('Другие столы', tables)
  }
  function click(sq) {
    let options = liveSelected
      ? chess.moves({ square: liveSelected, verbose: true }).filter((m) => m.to === sq)
      : []
    function play(m) {
      liveSelected = ''
      send({ op: 'move', table: id, ply: game.moves.length, move: m.lan })
    }
    if (options.length === 1) return play(options[0])
    if (options.length > 1) {
      tools.replaceChildren()
      for (let m of options) add('button', m.san, () => play(m), tools)
      return
    }
    liveSelected = liveSelected !== sq && chess.get(sq)?.color === seat ? sq : ''
    live(id)
  }
  watchChanges(
    () => [find()?.fen, find()?.draw, find()?.end],
    () => {
      liveSelected = ''
      live(id)
    },
  )
}
function friends() {
  сменаХозяина('Друзья')
  if (net.online && !state && !net.school) {
    lobby('Друзья школы', 'Войди в аккаунт школы и нажми «Войти во дворец».')
    action('К выбору персонажа', () => panel.close())
    return
  }
  visit(() => people(net.online ? 'Мои друзья' : 'Здесь'))
}
const avatars = new Map()
const общийОблик = пакетыИгроков(s)
const жители = создатЖителей(Math.random, trees, именаХозяев(), chars.length)
let звалЖитель = 0
function житель(ж) {
  lobby('Карточка игрока', 'В зале · этаж 1')
  const box = add('div')
  box.className = 'personHero'
  add('img', '', null, box).src = portraits[ж.avatar]
  const txt = add('div', '', null, box)
  add('strong', ж.name, null, txt)
  add('div', ж.status, null, txt)
  add('small', 'Ур. ' + ж.ступен + '  ·  Эло ' + ж.elo, null, txt)
  if (ж.роль === 'шахматы') {
    action('Сыграть партию', () => computer(ж.сила, null, ж))
    add('p', 'Партия начнётся сразу. Ты играешь белыми.')
  } else {
    const игра = ж.роль === 'бой' ? 'air' : 'race'
    action(ж.роль === 'бой' ? 'Полететь вместе' : 'Поехать вместе', () => {
      panel.close()
      arc.vmeste(игра, ж.name)
    })
    add('p', ж.роль === 'бой' ? 'Воздушный бой до пяти пилотов.' : 'Горное ралли · 12 км.')
  }
  action('‹  К игрокам', () => people('Здесь'))
}
function openPerson(p) {
  visit(() => (p.id > 0 ? person(p.id) : житель(p)))
}
function actor(p, place = s) {
  let body = (chars[p.avatar] || chars[0]).clone()
  body.scale.setScalar(0.394)
  let shadow = contact.clone()
  shadow.material = contact.material.clone()
  shadow.material.opacity = 0.92
  shadow.visible = true
  place.add(body, shadow)
  const tag = add('button', '', () => openPerson(p), hud)
  tag.className = 'nametag'
  tag.hidden = true
  const title = add('span', '', null, tag),
    sub = add('span', '', null, tag)
  return { tag, body, shadow, title, sub, avatar: p.avatar, placed: false, части: общийОблик.добавить(body) }
}
function updatePlayers(now, dt) {
  if (!playing || !state) return
  c.updateMatrixWorld()
  шагЖителей(жители, dt, Math.random, trees, { x, y, z })
  if (!звалЖитель && now - began > 22000 && !panel.open) {
    звалЖитель = 1
    const зовет = жители[Math.floor(Math.random() * жители.length)]
    hint(
      зовет.name +
        (зовет.роль === 'шахматы'
          ? ' зовёт сыграть в шахматы'
          : зовет.роль === 'бой'
            ? ' зовёт в воздушный бой'
            : ' зовёт на гонки'),
    )
  }
  const гости = state.users.filter((p) => p.online && p.id !== state.me)
  for (const p of гости) {
    const точка = p.uid && net.движение?.(p.uid, now)
    p.плавно = точка || null
  }
  const arr = [...жители, ...гости]
  const mine = me()
  if (mine?.emote) arr.push(mine)
  const used = new Set(),
    rects = []
  const ref = local(x, y, level)
  let показано = 0
  const предел = качество.слабо ? 14 : 28
  arr.sort((а, б) => hypot(x - а.x, y - а.y) - hypot(x - б.x, y - б.y))
  for (let p0 of arr) {
    const p = p0.плавно ? { ...p0, ...p0.плавно } : p0
    let dist = hypot(x - p.x, y - p.y),
      other = local(p.x, p.y, min(2, Math.floor(p.z / 8)))
    if (
      показано >= предел ||
      abs(p.z - z) > 3 ||
      dist > 24 ||
      ((other.d > 25 || ref.d > 25) && other.R !== ref.R) ||
      (other.d > 25 !== ref.d > 25 && ref.R.open < 0.75)
    )
      continue
    let item = avatars.get(p.id)
    if (item && item.avatar !== p.avatar) {
      item.tag.remove()
      s.remove(item.body, item.shadow)
      item.shadow.material.dispose()
      item = null
    }
    if (!item) {
      item = actor(p)
      avatars.set(p.id, item)
    }
    used.add(p.id)
    показано++
    const { body, shadow, title, sub, tag } = item,
      own = p.id === state.me
    const dest = new V(
        p.x,
        p.y,
        p.z + 0.034 + (p.z % 8 < 0.01 ? подъемВМире(p.x, p.y, Math.round(p.z / 8)) : 0),
      ),
      gap = body.position.distanceTo(dest),
      точно = !!p0.плавно || p.id < 0
    const новый = !item.placed
    body.position.lerp(dest, новый || gap > 5 || точно ? 1 : 1 - Math.exp(-7 * dt))
    item.placed = true
    const идет = точно ? (p.ход || 0) > 0.35 : gap > 0.08
    const лицо = p.id < 0 && !идет && dist < 4 ? pi - Math.atan2(x - p.x, y - p.y) : p.face
    body.rotation.z += angle(лицо - body.rotation.z) * (новый ? 1 : 1 - Math.exp(-11 * dt))
    body.visible = shadow.visible = !own
    shadow.position.set(body.position.x, body.position.y, Math.floor(p.z / 8) * 8 + 0.052)
    const emote = p.emote || '',
      wave =
        emote === 'Привет!' ||
        emote === 'Радость' ||
        (p.id < 0 && !идет && dist < 3 && sin(now * 0.0016 + p.id) > 0.55)
    const limbsOf = own ? hero.children : body.children
    let index = 0
    for (let part of limbsOf)
      if (part.isGroup) {
        let arm = part.position.z > 2.3,
          side = part.userData.side || (part.children[0].position.x > 0 ? 1 : -1)
        let gesture = wave
          ? 2.3 + 0.4 * sin(now * 0.012)
          : emote === 'Думаю…'
            ? 1.46
            : emote
              ? 1.04
              : 0
        if (own && !gesture) continue
        part.rotation.x =
          arm && gesture && (side > 0 || emote === 'Радость')
            ? -gesture
            : идет
              ? 0.49 * sin(now * 0.012 + p.id) * side * (arm ? -1 : 1)
              : 0
        index++
      }
    let v = body.position.clone()
    v.z += 2.04
    v.project(c)
    let u = ((v.x + 1) * innerWidth) / 2,
      h = ((1 - v.y) * innerHeight) / 2
    const hide =
      v.z > 1 ||
      v.z < 0 ||
      h < 100 ||
      h > innerHeight ||
      u < 58 ||
      u > innerWidth - 58 ||
      dist > 13 ||
      rects.some(([a, b]) => abs(u - a) < 132 && abs(h - b) < 54)
    if (tag.hidden !== hide) tag.hidden = hide
    if (hide) continue
    rects.push([u, h])
    let a = p.name + '  ·  Ур. ' + (p.ступен || 1) + '  ·  Эло ' + (p.elo ?? '—')
    let b = emote || (p.table ? '♟ За столом' : p.status || 'Открыть профиль')
    const changed = title.textContent !== a || sub.textContent !== b
    if (title.textContent !== a) title.textContent = a
    if (sub.textContent !== b) sub.textContent = b
    if (changed || item.tagViewport !== innerWidth || !item.tagWidth) {
      item.tagWidth = tag.offsetWidth
      item.tagHeight = tag.offsetHeight
      item.tagViewport = innerWidth
    }
    const left = Math.round(u - item.tagWidth / 2) + 'px', top = Math.round(h - item.tagHeight) + 'px'
    if (tag.style.left !== left) tag.style.left = left
    if (tag.style.top !== top) tag.style.top = top
  }
  for (let [id, item] of avatars)
    if (!used.has(id)) {
      s.remove(item.body, item.shadow)
      item.shadow.material.dispose()
      item.tag.remove()
      avatars.delete(id)
    }
  общийОблик.кадр(avatars.values())
  for (let R of rooms) if (R.hall.visible && R.stage) updateStage(R)
}
r.domElement.addEventListener('pointerup', (e) => {
  if (panel.open || !tap || !playing || hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > 9)
    return
  let ray = new T.Raycaster()
  ray.layers.enable(2)
  ray.setFromCamera(
    new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
    c,
  )
  let hits = [...avatars].filter(
    ([id, o]) => o.body.visible && !o.tag.hidden && ray.intersectObject(o.body, true).length,
  )
  if (hits.length) {
    let id = hits[0][0],
      p = who(id) || жители.find((a) => a.id === id)
    if (p) openPerson(p)
  }
})
function setupStage(R) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(
    new T.PlaneGeometry(5.28, 5.28),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
  )
  screen.position.set(0, конец - 0.05, 3.27)
  screen.rotation.x = pi / 2
  R.hall.add(screen)
  R.stage = { canvas, texture, people: [], tag: null, key: '', pieces: [] }
}
function currentTable() {
  return state?.games.find((g) => !g.end && g.public)
}
function updateStage(R) {
  const t = R.stage,
    match = currentTable(),
    key = match?.fen || 'opening'
  if (t.key === key) return
  t.key = key
  const g = match ? new Chess(match.fen) : new Chess(),
    q = t.canvas.getContext('2d')
  let pieces = g.board().flat()
  for (let j = 0; j < 64; j++) {
    let u = j % 8,
      v = j >> 3,
      p = pieces[j]
    q.fillStyle = (u + v) % 2 ? '#134537' : '#ffefc7'
    q.fillRect(u * 96, v * 96, 96, 96)
    if (p) {
      q.lineWidth = 3
      q.strokeStyle = p.color === 'w' ? '#432f1c' : '#f8d480'
      q.fillStyle = p.color === 'w' ? '#fff9ee' : '#1e1811'
      q.font = '81px DejaVu Sans'
      q.textAlign = 'center'
      q.textBaseline = 'middle'
      const glyph = '♚♛♜♝♞♟'['kqrbnp'.indexOf(p.type)]
      q.strokeText(glyph, u * 96 + 48, v * 96 + 53)
      q.fillText(glyph, u * 96 + 48, v * 96 + 53)
    }
  }
  t.texture.needsUpdate = true
  for (let o of t.people) R.hall.remove(o)
  t.people = []
  if (t.tag) R.hall.remove(t.tag)
  t.tag = lettering(
    R.hall,
    match ? 'В эфире  ·  Смотреть' : 'Учебная партия',
    -осьСтола,
    стол1 - 0.17,
    2.64,
    2.45,
    0.48,
  )
  for (let side of [-1, 1]) {
    let av = match ? who(side < 0 ? match.w : match.b)?.avatar : side < 0 ? 3 : 4
    let body = (chars[av] || chars[0]).clone()
    body.position.set(-осьСтола, стол1 + 1.17 * side, 0.032)
    body.rotation.z = side < 0 ? pi : 0
    body.scale.setScalar(0.367)
    for (let o of body.children) if (o.isGroup) o.rotation.x = o.position.z < 2.3 ? -0.76 : -0.96
    R.hall.add(body)
    t.people.push(body)
  }
  const order = 'pnbrqk'
  if (!t.pieces.length) {
    for (let color of ['w', 'b'])
      for (let k = 0; k < 6; k++) {
        const height = [0.155, 0.216, 0.23, 0.26, 0.301, 0.341][k]
        const profile = [
          [0, 0],
          [0.07, 0],
          [0.071, 0.024],
          [0.046, 0.04],
          [0.025, height * 0.58],
          [0.05, height * 0.66],
          [0.042, height * 0.74],
          [0.058, height * 0.89],
          [0.039, height],
          [0, height],
        ]
        const geo = new T.LatheGeometry(
          profile.map(([a, b]) => new T.Vector2(a, b)),
          12,
        )
        geo.rotateX(pi / 2)
        const ins = new T.InstancedMesh(
          geo,
          new T.MeshStandardMaterial({
            color: color === 'w' ? 0xfff1c9 : 0x161524,
            roughness: 0.31,
            metalness: 0.15,
          }),
          16,
        )
        ins.frustumCulled = false
        t.pieces.push(ins)
        R.hall.add(ins)
      }
  }
  t.pieces.forEach((o) => (o.count = 0))
  pieces.forEach((p, j) => {
    if (p) {
      let o = t.pieces[order.indexOf(p.type) + (p.color === 'b' ? 6 : 0)]
      o.setMatrixAt(
        o.count++,
        new T.Matrix4().makeTranslation(
          -осьСтола + ((j % 8) - 3.5) * 0.174,
          стол1 + (3.5 - (j >> 3)) * 0.174,
          1.199,
        ),
      )
      o.instanceMatrix.needsUpdate = true
    }
  })
}
const workerURL = PALACE_CHESS_WORKER
function calculate(g, n, done) {
  let fen = g.fen(),
    worker,
    ended = false
  let timeout = setTimeout(() => finish(null), 7000)
  function finish(m) {
    if (ended) return
    ended = true
    clearTimeout(timeout)
    worker?.terminate()
    if (g.fen() !== fen) return
    let legal = g.moves({ verbose: true }),
      pick = legal.find(
        (k) => k.from === m?.from && k.to === m?.to && (!k.promotion || k.promotion === 'q'),
      )
    done(
      pick || legal.find((m) => m.san.includes('#')) || legal.find((m) => m.captured) || legal[0],
      !pick,
    )
  }
  try {
    worker = new Worker(workerURL)
    worker.onmessage = (e) => finish(e.data)
    worker.onerror = (e) => {
      e.preventDefault()
      finish(null)
    }
    worker.postMessage([fen, n])
  } catch {
    finish(null)
  }
}
function computer(i, coach, соперник) {
  const ai = LEVELS[i],
    g = new Chess(),
    ключПартии = 'пк:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  let награждено = false
  let busy = false,
    selected = '',
    msg = '',
    ended = false,
    help
  function play(m) {
    g.move(m)
    help = null
    selected = ''
    msg = (соперник ? соперник.name : 'Компьютер') + ' думает…'
    if (g.isGameOver()) return show()
    busy = true
    show()
    let holder = content.querySelector('.grid')
    calculate(g, ai.offlineLevel, (reply, backup) => {
      if (!holder?.isConnected || !panel.open) return
      busy = false
      g.move(reply)
      msg =
        (backup && !соперник ? 'Резервный ход · ' : '') +
        (соперник ? соперник.name + ' · ' : coach ? coach.name + ' · ' : '') +
        reply.san +
        '   ·   Ход белых'
      if (coach && coach.style === 'friendly' && !g.isGameOver())
        msg += '   ·   Проверь, какие поля теперь атакованы.'
      show()
    })
  }
  function pick(sq) {
    if (busy || g.isGameOver() || ended) return
    let moves = selected
      ? g.moves({ square: selected, verbose: true }).filter((m) => m.to === sq)
      : []
    if (moves.length > 1) {
      screen('Превращение')
      moves.forEach((m) => action(m.san, () => play(m)))
      action('Назад', show)
      return
    }
    if (moves.length) return play(moves[0])
    selected = g.get(sq)?.color === 'w' && selected !== sq ? sq : ''
    show()
  }
  function show() {
    let end = ended || g.isGameOver()
    if (end && !награждено && !coach && g.history().length >= 2) {
      награждено = true
      наградит({
        ключ: ключПартии,
        режим: 'ai',
        сложност: ai.key,
        цель: ai.elo,
        итог: ended ? 'loss' : g.isCheckmate() ? (g.turn() === 'w' ? 'loss' : 'win') : 'draw',
        ходы: g.history({ verbose: true }).map((m) => ({
          from: m.from,
          to: m.to,
          san: m.san,
          ...(m.promotion ? { promotion: m.promotion } : {}),
        })),
        позиция: g.fen(),
        цвет: 'white',
        соперник: соперник?.name || 'Компьютер · ' + levelTitles[i],
      })
    }
    screen(
      соперник?.name || coach?.name || 'Игра с компьютером',
      соперник
        ? 'Эло ' + соперник.elo + '  ·  Партия в зале'
        : levelTitles[i] + '  ·  ' + ai.elo + ' ELO  ·  Встроенный движок',
    )
    let grid = board(g, selected, pick)
    if (help) arrow(grid, help)
    let p = add(
      'div',
      end
        ? ended
          ? 'Ты сдался'
          : g.isCheckmate()
            ? g.turn() === 'w'
              ? 'Мат. Победа ' + (соперник ? 'соперника' : 'компьютера')
              : 'Мат. Ты выиграл!'
            : 'Ничья'
        : msg || 'Ход белых',
    )
    p.className = 'status'
    if (!busy && !end) {
      if (coach)
        action('Подсказка', () => {
          busy = true
          p.textContent = 'Ищем продолжение…'
          calculate(g, 2, (m) => {
            if (!grid.isConnected || !panel.open) return
            busy = false
            help = m
            selected = m.from
            msg = coach.name + ' предлагает ' + m.san
            show()
          })
        })
      action('Доска', () => palettes(show))
      if (g.history().length)
        action('Вернуть ход', () => {
          g.undo()
          g.undo()
          selected = ''
          help = null
          msg = ''
          show()
        })
      action('Сдаться', () => {
        screen('Закончить партию?')
        action('Сдаться', () => {
          ended = true
          show()
        })
        action('Продолжить', show)
      })
    }
    if (end) action('Сыграть снова', () => computer(i, coach, соперник))
    if (соперник) action('‹  К игроку', () => житель(соперник))
    else action('‹  Выбор уровня', coach ? trainers : levels)
  }
  show()
}
function stagePoint(k) {
  const row = Math.floor(k / 3)
  return [((k % 3) - 1) * 2.32 * (row % 2 ? -1 : 1), 32.95 + row * 1.81]
}
const positions = readPref('positions', {}),
  pending = readPref('pending', {}),
  retry = readPref('retry', {})
const amount = (i) => bank[COURSES[i].theme].length
function current(i) {
  let k =
    positions[i] ??
    (lastLesson[0] === i ? lastLesson[1] : null) ??
    bank[COURSES[i].theme].findIndex((_, n) => !progress[i]?.includes(n))
  return Math.max(0, Math.min(amount(i) - 1, k))
}
function meter(i, p = content) {
  let n = progress[i]?.length || 0,
    el = add('div', '', null, p)
  el.className = 'meter'
  add('div', 'Решено ' + n + ' из ' + amount(i), null, el)
  let bar = add('progress', '', null, el)
  bar.max = amount(i)
  bar.value = n
}
function banner(title, caption) {
  let box = add('div')
  box.className = 'academyBanner'
  add('strong', title, null, box)
  add('span', caption, null, box)
  return box
}
function courses() {
  сверитУспехи()
  сменаХозяина('Обучение')
  screen('Темы задач', '4 раздела · темы открываются по порядку')
  panel.classList.add('academy')
  const доступ = темыОткрыты(
    progress,
    COURSES.map((_, j) => amount(j)),
  )
  let [i, k] = lastLesson
  let box = banner(
    COURSES[i].title,
    'Уровень ' + (1 + Math.floor(k / 20)) + '   ·   Задача № ' + (k + 1),
  )
  add('button', 'Продолжить', () => exercise(i, k), box)
  for (let section of COURSE_SECTIONS) {
    add('h3', section.label)
    COURSES.forEach((c, j) => {
      if (c.section === section.id)
        row(
          доступ[j] ? String(j + 1) : '🔒',
          c.title,
          (progress[j]?.length || 0) + ' / ' + amount(j) + '   ·   ' + c.description,
          () => темаПути(j),
          ['#cdeedc', '#fee1a2', '#deecff', '#dfd8fb'][j % 4],
        )
    })
  }
  action('‹  Задачи', tasks)
}
function numbers(i, stage = Math.floor(current(i) / 20), filter = 'all') {
  let c = COURSES[i],
    size = amount(i),
    now = current(i),
    done = progress[i] || [],
    miss = retry[i] || []
  screen(c.title, 'Тема ' + (i + 1) + ' из 21   ·   ' + c.description)
  panel.classList.add('academy', 'numbers')
  let box = banner(
    'Ты здесь   ·   № ' + (now + 1),
    'Уровень ' + (Math.floor(now / 20) + 1) + ' из 20',
  )
  add('button', 'Продолжить', () => exercise(i, now), box)
  meter(i)
  let select = add('div')
  select.className = 'toolrow picklevel'
  let selectList = add('select', '', null, select)
  selectList.setAttribute('aria-label', 'Уровень')
  for (let t = 0; t < Math.ceil(size / 20); t++) {
    let start = t * 20 + 1,
      until = Math.min(size, start + 19),
      count = done.filter((n) => n >= start - 1 && n < until).length
    let opt = add(
      'option',
      'Уровень ' + (t + 1) + '   ·   ' + start + '–' + until + '   (' + count + '/20)',
      null,
      selectList,
    )
    opt.value = t
    opt.selected = t === stage
  }
  selectList.onchange = () => numbers(i, Number(selectList.value), 'all')
  let input = add('input', '', null, select)
  input.type = 'number'
  input.inputMode = 'numeric'
  input.min = 1
  input.max = size
  input.placeholder = '№ 1–' + size
  input.setAttribute('aria-label', 'Номер задачи')
  function jumpTo() {
    let v = Number(input.value)
    if (v >= 1 && v <= size && Number.isInteger(v)) exercise(i, v - 1)
    else {
      input.setCustomValidity('Укажи целое число от 1 до ' + size)
      input.reportValidity()
    }
  }
  input.oninput = () => input.setCustomValidity('')
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      jumpTo()
    }
  }
  add('button', 'Перейти', jumpTo, select)
  let filters = add('div')
  filters.className = 'toolrow pickfilter'
  for (let [f, label] of [
    ['all', 'Все'],
    ['new', 'Не решены'],
    ['retry', 'Повторить · ' + miss.length],
  ])
    add('button', label, () => numbers(i, stage, f), filters).classList.toggle(
      'chosen',
      filter === f,
    )
  if (filter === 'retry') {
    selectList.hidden = true
    add(
      'div',
      miss.length ? 'Повторение · все уровни темы' : 'В этой теме пока нечего повторять.',
    ).className = 'legend'
  }
  let grid = add('div')
  grid.className = 'numbergrid'
  for (
    let k = filter === 'retry' ? 0 : stage * 20;
    k < (filter === 'retry' ? size : min(size, stage * 20 + 20));
    k++
  ) {
    if ((filter === 'new' && done.includes(k)) || (filter === 'retry' && !miss.includes(k)))
      continue
    let b = add('button', String(k + 1), () => exercise(i, k), grid)
    b.className = [
      k === now ? 'here' : '',
      miss.includes(k) ? 'missed' : done.includes(k) ? 'complete' : '',
    ].join(' ')
    b.setAttribute(
      'aria-label',
      'Задача ' + (k + 1) + (k === now ? ' текущая' : '') + (done.includes(k) ? ' решена' : ''),
    )
  }
  if (!grid.children.length && filter !== 'retry') {
    add('p', 'На этом уровне таких задач нет.')
    let next =
      filter === 'retry'
        ? miss[0]
        : Array.from({ length: size }, (_, k) => k).find((k) => !done.includes(k))
    if (next != null)
      action('Перейти к № ' + (next + 1), () => numbers(i, Math.floor(next / 20), filter))
  }
  add('div', '● Текущая     ✓ Решена     ↻ Для повтора').className = 'legend'
  let controls = add('div')
  controls.className = 'toolrow controls'
  if (filter !== 'retry')
    add('button', '‹  Уровень', () => numbers(i, stage - 1, filter), controls).disabled =
      stage === 0
  add('button', 'Все темы', courses, controls)
  if (filter !== 'retry')
    add('button', 'Уровень  ›', () => numbers(i, stage + 1, filter), controls).disabled =
      (stage + 1) * 20 >= size
  action('‹  Задачи', tasks)
}
function route() {
  courses()
}
const курсыСайта = COURSES.map((к) => ({ id: к.courseId, theme: к.theme }))
let забегИдет = null
function забегСтарт() {
  if (забегИдет) return
  if (panel.open) panel.close()
  unlock()
  const frame = document.createElement('iframe')
  frame.title = 'Бег по крышам'
  frame.src = '/rooftops/index.html'
  frame.allow = 'autoplay; fullscreen'
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:20000;background:#101822'
  const exit = document.createElement('button')
  exit.textContent = '‹ Во дворец'
  exit.style.cssText = 'position:fixed;right:8px;bottom:50%;z-index:20001;padding:5px 9px;font-size:12px'
  exit.onclick = () => {
    frame.remove()
    exit.remove()
    забегИдет = null
    unlock()
    window.focus()
  }
  забегИдет = frame
  document.body.append(frame, exit)
  frame.focus()
}
function наградит(партия) {
  if (!net.награды) return
  net.награды.начислит(партия).then((итог) => {
    const слова = словаНаграды(итог)
    if (!слова) return
    if (net.лавка) {
      net.лавка.монеты = итог.всего
      net.лавка.версия++
    }
    alertUser(слова)
    ведущий.сказат(
      слова,
      партия.итог === 'loss' ? 'warning' : 'good',
      партия.итог === 'win' ? 'радост' : 'да',
    )
  })
}
let сверка = null
function сверитУспехи() {
  if (!net.успехи || сверка) return
  сверка = net.успехи
    .сверит(курсыСайта, progress)
    .then((итог) => {
      if (итог === null) сверка = null
      if (!итог) return
      pref('progress', progress)
      solved = max(
        solved,
        Object.values(progress).reduce((сумма, список) => сумма + список.length, 0),
      )
      save()
      версияПути++
      ведущий.сказат('Подтянула твои решённые задачи с сайта школы.', 'good', 'да')
    })
    .catch(() => {
      сверка = null
    })
}
function турнирыШколы(сообщение = '') {
  screen('Турниры', 'Расписание школы «Ход Конём»')
  panel.classList.add('academy')
  content.dataset.лавка = 'турниры'
  if (сообщение) add('div', сообщение).className = 'status success'
  const ждет = add('div', 'Загружаем турниры…')
  ждет.className = 'status'
  net.турниры
    .список()
    .then((список) => {
      if (!panel.open || content.dataset.лавка !== 'турниры' || !ждет.isConnected) return
      ждет.remove()
      if (!список.length) add('p', 'Турниров пока нет. Загляни позже.')
      for (const т of список.slice(0, 12)) {
        const карточка = add('div')
        карточка.className = 'турнир ' + (т.статус || '')
        const шапка = add('div', '', null, карточка)
        add('strong', т.имя, null, шапка)
        if (т.метка) add('em', т.метка, null, шапка)
        add(
          'span',
          [
            когда(т.начало),
            т.контрол && '⏱ ' + т.контрол,
            т.формат,
            т.мест && 'до ' + т.мест + ' чел.',
          ]
            .filter(Boolean)
            .join('   ·   '),
          null,
          карточка,
        )
        const кнопки = add('div', '', null, карточка)
        кнопки.className = 'toolrow'
        if (т.статус === 'upcoming')
          add(
            'button',
            т.участвую ? 'Покинуть' : 'Участвовать',
            async (событие) => {
              событие.currentTarget.disabled = true
              const итог = await (т.участвую
                ? net.турниры.покинут(т.id)
                : net.турниры.вступит(т.id))
              ведущий.сказат(итог.текст, итог.ok ? 'good' : 'error', итог.ok ? 'да' : 'нет')
              if (panel.open && content.dataset.лавка === 'турниры') турнирыШколы(итог.текст)
            },
            кнопки,
          )
        else if (т.участвую) add('span', 'Ты участвуешь', null, кнопки)
        const ссылка = schoolPage(
          т.статус === 'active' ? 'Играть на сайте' : 'Подробнее',
          '/tournaments/' + т.id,
        )
        кнопки.append(ссылка)
      }
      schoolPage('Все турниры на сайте', '/tournaments')
      action('Размяться с компьютером', () => levels())
    })
    .catch(() => {
      if (ждет.isConnected) ждет.textContent = 'Не удалось загрузить турниры. Проверь связь.'
    })
}
function темаПути(i) {
  const размеры = COURSES.map((_, j) => amount(j)),
    открыты = темыОткрыты(progress, размеры)
  if (открыты[i]) return путь(i)
  const прежняя = COURSES[i - 1],
    первый = сводка(progress[i - 1], размеры[i - 1]).уровни[0]
  screen(COURSES[i].title, 'Тема ' + (i + 1) + ' пока закрыта')
  panel.classList.add('academy')
  banner(
    'Сначала тема «' + прежняя.title + '»',
    'Пройди её первый уровень: реши ' +
      первый.порог +
      ' из ' +
      первый.размер +
      '. Сейчас решено ' +
      первый.готово +
      '.',
  )
  ведущий.сказат(
    'Эта тема откроется, когда пройдёшь первый уровень темы «' + прежняя.title + '».',
    'warning',
    'думает',
  )
  const ближняя = открыты.lastIndexOf(true)
  action('К открытой теме · ' + COURSES[ближняя].title, () => путь(ближняя))
  action('Свободная тренировка по этой теме', () => numbers(i))
  action('‹  Задачи', tasks)
}
function шагПути(i, номер) {
  const св = сводка(progress[i], amount(i)),
    уровен = св.уровни[номер ?? св.текущий],
    задача = следущая(progress[i], уровен)
  if (задача < 0) numbers(i, уровен.номер - 1)
  else exercise(i, задача)
}
function путь(i) {
  сверитУспехи()
  const c = COURSES[i],
    св = сводка(progress[i], amount(i)),
    тек = св.уровни[св.текущий]
  screen(
    c.title,
    'Путь темы   ·   ★ ' + св.звезд + ' из ' + св.уровни.length * 3 + '   ·   Решено ' + св.решено,
  )
  panel.classList.add('academy', 'тропа')
  const box = banner(
    'Уровень ' + тек.номер + '   ·   ' + тек.готово + ' из ' + тек.размер,
    правило(тек),
  )
  add('button', 'Продолжить', () => шагПути(i), box)
  const карта = add('div')
  карта.className = 'тропаКарта'
  const { точки, высота } = тропа(св.уровни.length)
  карта.style.height = высота + 'px'
  const пространство = 'http://www.w3.org/2000/svg',
    рисунок = document.createElementNS(пространство, 'svg')
  рисунок.setAttribute('viewBox', '0 0 100 ' + высота)
  рисунок.setAttribute('preserveAspectRatio', 'none')
  for (const [вид, от, до] of [
    ['впереди', св.текущий, точки.length - 1],
    ['пройдено', 0, св.текущий],
  ]) {
    const линия = document.createElementNS(пространство, 'polyline')
    линия.setAttribute(
      'points',
      точки
        .slice(от, до + 1)
        .map((т) => т.x + ',' + т.y)
        .join(' '),
    )
    линия.setAttribute('class', вид)
    рисунок.append(линия)
  }
  карта.append(рисунок)
  let здесь = null
  св.уровни.forEach((у, н) => {
    const узел = add(
      'button',
      '',
      () => {
        if (у.открыт) return шагПути(i, н)
        const нужен = св.уровни[св.текущий]
        alertUser(
          'Сначала пройди уровень ' + нужен.номер + ': реши ' + нужен.порог + ' из ' + нужен.размер,
        )
        ведущий.сказат(
          'Уровень ' + у.номер + ' пока закрыт. ' + правило(нужен),
          'warning',
          'думает',
        )
      },
      карта,
    )
    узел.className =
      'узел' +
      (у.открыт ? '' : ' закрыт') +
      (у.пройден ? ' пройден' : '') +
      (н === св.текущий ? ' текущий' : '') +
      (точки[н].x > 50 ? ' слева' : ' справа')
    узел.style.left = точки[н].x + '%'
    узел.style.top = точки[н].y + 'px'
    узел.style.setProperty('--доля', String(у.готово / у.размер))
    add('b', у.открыт ? String(у.номер) : '🔒', null, узел)
    add('i', '★'.repeat(у.звезды) + '☆'.repeat(3 - у.звезды), null, узел)
    add('small', у.открыт ? у.готово + ' / ' + у.размер : 'Уровень ' + у.номер, null, узел)
    узел.setAttribute(
      'aria-label',
      'Уровень ' +
        у.номер +
        (у.открыт
          ? ', решено ' + у.готово + ' из ' + у.размер + ', звёзд ' + у.звезды
          : ', закрыт'),
    )
    if (н === св.текущий) здесь = узел
  })
  const кнопки = add('div')
  кнопки.className = 'toolrow controls'
  add('button', 'Все номера', () => numbers(i, св.текущий), кнопки)
  add('button', 'Все темы', courses, кнопки)
  action('‹  Задачи', tasks)
  здесь?.scrollIntoView({ block: 'center' })
}
function tasks() {
  сверитУспехи()
  сменаХозяина('Задачи')
  screen('Решать задачи', '21 тема  ·  8 400 позиций')
  panel.classList.add('academy')
  let [i, k] = lastLesson,
    day = Math.floor(Date.now() / 86400000)
  const св = сводка(progress[i], amount(i)),
    тек = св.уровни[св.текущий]
  let box = banner(
    COURSES[i].title,
    'Путь   ·   Уровень ' +
      тек.номер +
      '   ·   ' +
      тек.готово +
      ' из ' +
      тек.размер +
      '   ·   ★ ' +
      св.звезд,
  )
  add('button', 'Продолжить путь', () => шагПути(i), box)
  row('➜', 'Карта пути', 'Уровни, звёзды и что откроется дальше', () => путь(i), '#c9f0d8')
  row(
    '▦',
    'Выбрать номер',
    'Последняя задача № ' + (k + 1) + '  ·  20 уровней по 20',
    () => numbers(i),
    '#ffe2a6',
  )
  row('♜', 'Обучение по темам', '21 курс · 4 раздела', courses, '#b8d4ff')
  row(
    '▣',
    'Задача дня',
    'Новая позиция каждый день',
    () => exercise(day % 21, day % 400),
    '#ffc6dc',
  )
  row(
    '♨',
    'Тактический штурм',
    '3 минуты, 3 жизни',
    () =>
      exercise(0, Math.floor(Math.random() * 400), {
        end: Date.now() + 180000,
        lives: 3,
        score: 0,
      }),
    '#ffce98',
  )
  row(
    '⚄',
    'Случайная задача',
    'Любая тема и сложность',
    () => exercise(Math.floor(Math.random() * 21), Math.floor(Math.random() * 400)),
    '#f9d69a',
  )
  row(
    '⚡',
    'Тактическая дуэль',
    'Сетевая тактика появится позже · пока доступны шахматы',
    () => friends(),
    '#e4ccff',
  )
  action('‹  Играть', lounge)
}
function exercise(i, k, rush) {
  const course = COURSES[i],
    list = bank[course.theme],
    key = i + '-' + k
  let [fen, moves, rating] = list[k],
    g = new Chess(fen)
  function uci(m) {
    return { from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || 'q' }
  }
  g.move(uci(moves[0]))
  const flip = g.turn() === 'b'
  let j = 1,
    sel = '',
    msg = '',
    hint = false,
    won = false
  if (!rush) {
    positions[i] = k
    pref('positions', positions)
    lastLesson = [i, k]
    pref('last', lastLesson)
    let prior = pending[key] || 1
    if (prior < moves.length && prior % 2 === 1) while (j < prior) g.move(uci(moves[j++]))
  }
  function finish() {
    screen('Штурм завершён', 'Решено задач   ·   ' + rush.score)
    action('К задачам', tasks)
  }
  function pick(sq) {
    if (won) return
    if (rush && Date.now() >= rush.end) return finish()
    let opts = sel ? g.moves({ square: sel, verbose: true }).filter((m) => m.to === sq) : []
    if (opts.length > 1) {
      screen('Превращение')
      opts.forEach((m) => action(m.san, () => commit(m)))
      action('Назад', show)
      return
    }
    if (opts.length) return commit(opts[0])
    sel = g.get(sq)?.color === g.turn() && sel !== sq ? sq : ''
    show()
  }
  function mark() {
    let a = (retry[i] ??= [])
    if (!a.includes(k)) a.push(k)
    pref('retry', retry)
  }
  function commit(m) {
    if (rush && Date.now() >= rush.end) return finish()
    let a = g.move(m)
    sel = ''
    hint = false
    if (a.lan !== moves[j] && !g.isCheckmate()) {
      g.undo()
      msg = 'Попробуй другое продолжение'
      ведущий.сказат(
        'Не то. Посмотри, какие фигуры под ударом, и попробуй другое продолжение.',
        'error',
        'нет',
      )
      if (rush) {
        if (--rush.lives === 0) return finish()
      } else mark()
      return show()
    }
    j++
    msg = 'Верно! Найди продолжение.'
    if (j >= moves.length || g.isCheckmate()) {
      won = true
      msg = g.isCheckmate() ? 'Верно! Мат.' : 'Задача решена!'
      let итог = null
      if (rush) rush.score++
      else {
        const до = сводка(progress[i], list.length)
        let group = (progress[i] ??= [])
        if (!group.includes(k)) {
          group.push(k)
          solved++
          save()
          pref('progress', progress)
          версияПути++
          итог = исход(до, сводка(group, list.length))
          net.успехи?.сохранит(курсыСайта, progress, i).catch(() => {})
        }
        retry[i] = (retry[i] || []).filter((n) => n !== k)
        pref('retry', retry)
        delete pending[key]
        pref('pending', pending)
        let next = list.findIndex((_, n) => n > k && !group.includes(n))
        if (next < 0) next = list.findIndex((_, n) => !group.includes(n))
        positions[i] = next < 0 ? k : next
        pref('positions', positions)
        lastLesson = [i, positions[i]]
        pref('last', lastLesson)
      }
      const новост = обУровне(итог, course.title)
      if (новост) msg = новост
      ведущий.сказат(
        новост || (g.isCheckmate() ? 'Мат! Отличное решение.' : 'Решено! Так держать.'),
        'good',
        новост ? 'радост' : 'да',
      )
    } else {
      ведущий.сказат('Верно! Теперь найди следующий ход.', 'good', 'да')
      g.move(uci(moves[j++]))
      if (!rush) {
        pending[key] = j
        pref('pending', pending)
      }
    }
    show()
  }
  function show() {
    screen(
      course.title,
      'Уровень ' +
        (Math.floor(k / 20) + 1) +
        ' / 20   ·   Задача ' +
        (k + 1) +
        ' / ' +
        list.length +
        '   ·   ★ ' +
        rating,
    )
    panel.classList.add('challenge')
    let grid = board(g, sel, pick, flip)
    if (hint) {
      let m = uci(moves[j])
      arrow(grid, m)
      if (flip) grid.lastChild.style.transform = 'rotate(180deg)'
    }
    let p = add('div', msg || 'Найдите лучший ход   ·   ' + (flip ? 'Ход чёрных' : 'Ход белых'))
    p.className = 'status' + (won ? ' success' : '')
    if (rush) {
      let status = add('p')
      refreshClock = () => {
        let t = rush.end - Date.now()
        if (t <= 0) return finish()
        status.textContent = clockLabel(t) + '  ·  ♥ ' + rush.lives + '  ·  Решено ' + rush.score
      }
      refreshClock()
    }
    if (!rush) {
      let strip = add('div')
      strip.className = 'numbergrid strip'
      let first = max(0, min(k - 2, list.length - 5))
      for (let n = first; n < first + 5; n++) {
        let b = add('button', String(n + 1), () => exercise(i, n), strip)
        b.className =
          (n === k ? 'here ' : '') +
          (progress[i]?.includes(n) ? 'complete' : retry[i]?.includes(n) ? 'missed' : '')
        b.disabled = n === k
      }
      if (won && progress[i].length === list.length)
        action('Тема пройдена · Выбрать другую', courses)
      else if (won)
        action('Следующая задача · № ' + (positions[i] + 1), () => exercise(i, positions[i]))
      if (won) action('Карта пути · уровень ' + (Math.floor(k / 20) + 1), () => путь(i))
      let tools = add('div')
      tools.className = 'toolrow controls'
      if (!won)
        add(
          'button',
          'Подсказка',
          () => {
            hint = true
            sel = moves[j].slice(0, 2)
            msg = 'Посмотри на поле ' + moves[j].slice(2, 4)
            ведущий.сказат(
              'Подсказка: посмотри на поле ' + moves[j].slice(2, 4) + '.',
              'warning',
              'думает',
            )
            show()
          },
          tools,
        )
      if (!won)
        add(
          'button',
          'Пропустить',
          () => {
            mark()
            exercise(i, (k + 1) % list.length)
          },
          tools,
        )
      add(
        'button',
        'Сначала',
        () => {
          delete pending[key]
          pref('pending', pending)
          exercise(i, k)
        },
        tools,
      )
      action('Все номера · Уровень ' + (Math.floor(k / 20) + 1), () =>
        numbers(i, Math.floor(k / 20)),
      )
    } else if (won) action('Следующая задача', () => exercise(i, (k + 1) % list.length, rush))
    action('‹  К задачам', tasks)
  }
  show()
}

const mateLines = ['', 'f3 e5 g4', 'e4 e5 Qf3 Nc6 Bc4 d6']
function chess(mode, index = 0, fresh = false) {
  const cpu = mode === 'Тренировка',
    task = mode === 'Мат в один ход'
  let g = games[mode],
    sel = '',
    note = ''
  if (fresh || !g || task) {
    g = games[mode] = new Chess()
    if (task) {
      if (index === 0) g.load('7k/8/5KQ1/8/8/8/8/8 w - - 0 1')
      else mateLines[index].split(' ').forEach((m) => g.move(m))
    } else {
      let [minutes, inc] = localTC === '∞' ? [0, 0] : localTC.split('+').map(Number)
      timers[mode] = {
        w: 60000 * minutes,
        b: 60000 * minutes,
        start: null,
        increment: inc * 1000,
        label: localTC,
      }
    }
  }
  let clock = mode === 'Вдвоём' && timers[mode].label !== '∞' ? timers[mode] : null,
    helpMove
  function move(m) {
    if (clock) {
      syncClock(mode, g)
      if (clock.done) return show()
    }
    if (clock) clock[g.turn()] += clock.increment
    helpMove = null
    g.move(m)
    sel = ''
    note = ''
    if (task && !g.isCheckmate()) {
      g.undo()
      note = 'Мата пока нет. Попробуй другой ход.'
      return show()
    }
    if (cpu && !g.isGameOver()) {
      const weights = { p: 1, b: 3, n: 3, r: 5, q: 9, k: 0 }
      let choices = g
        .moves({ verbose: true })
        .map((m) => [
          m,
          Math.random() +
            (weights[m.captured] || 0) +
            (m.san.includes('#') ? 100 : m.san.includes('+') ? 1 : 0) +
            (m.promotion === 'q' ? 9 : 0),
        ])
      g.move(choices.sort((a, b) => b[1] - a[1])[0][0])
    }
    if (task) {
      solved++
      save()
    } else if (g.isGameOver() && mode !== 'Свободная доска') {
      historyLog.unshift(g.history())
      historyLog = historyLog.slice(0, 12)
      save()
    }
    show()
  }
  function click(sq) {
    if (g.isGameOver() || clock?.done) return
    let opts = sel ? g.moves({ square: sel, verbose: true }).filter((m) => m.to === sq) : []
    if (opts.length > 1) {
      screen('Превращение пешки')
      for (let m of opts)
        action({ q: 'Ферзь', n: 'Конь', b: 'Слон', r: 'Ладья' }[m.promotion], () => move(m))
      action('Назад', show)
      return
    }
    if (opts.length) return move(opts[0])
    sel = g.get(sq)?.color === g.turn() && sel !== sq ? sq : ''
    note = ''
    show()
  }
  function show() {
    if (clock) syncClock(mode, g)
    let end = g.isGameOver() || clock?.done,
      turn = g.turn() === 'w'
    screen(
      task ? mode + ' · ' + (index + 1) + '/3' : mode,
      clock?.done ||
        (end
          ? g.isCheckmate()
            ? task
              ? 'Верно! Мат.'
              : turn
                ? 'Мат. Чёрные выиграли'
                : 'Мат. Белые выиграли'
            : 'Ничья'
          : note || (turn ? 'Ход белых' : 'Ход чёрных') + (g.inCheck() ? ' · Шах' : '')),
    )
    board(g, sel, click)
    if (!task) {
      let portraitsBar = add('div')
      portraitsBar.className = 'players'
      for (let side of [1, 0]) {
        let pl = add('div', '', null, portraitsBar)
        pl.className = turn !== !!side && !end ? 'current' : ''
        let pic = add('img', '', null, pl)
        pic.src = portraits[side ? (chosen + 1) % 6 : chosen]
        add('span', side ? (cpu ? 'Компьютер' : 'Чёрные') : 'Белые', null, pl)
        if (clock) add('span', clockLabel(clock[side ? 'b' : 'w']), null, pl).className = 'time'
      }
      if (clock && !end) {
        refreshClock = () => {
          if (!portraitsBar.isConnected) {
            refreshClock = () => {}
            return
          }
          syncClock(mode, g)
          if (clock.done) {
            refreshClock = () => {}
            return show()
          }
          portraitsBar
            .querySelectorAll('.time')
            .forEach((el, i) => (el.textContent = clockLabel(clock[i ? 'w' : 'b'])))
        }
      }
    }
    if (task) {
      if (helpMove && !end) arrow(content.querySelector('.grid'), helpMove)
      if (end)
        add(
          'p',
          'Король под шахом. Нет ни безопасного поля, ни способа закрыться или взять фигуру.',
        )
      action(end ? 'Следующая задача' : 'Подсказка', () => {
        if (end) return chess(mode, (index + 1) % mateLines.length)
        helpMove = g.moves({ verbose: true }).find((m) => m.san.includes('#'))
        sel = helpMove.from
        note = 'Сделай ход по стрелке'
        show()
      })
    } else {
      let moves = g.history()
      add('p', (getOpeningName(moves) || '') + '   ' + moves.slice(-8).join(' '))
      if (clock && !end) {
        for (let option of ['Ничья', 'Сдаться'])
          action(option, () => {
            screen(option === 'Ничья' ? 'Оба согласны на ничью?' : 'Подтвердить сдачу?')
            action('Подтвердить', () => {
              syncClock(mode, g)
              if (!clock.done)
                clock.done =
                  option === 'Ничья'
                    ? 'Ничья по соглашению'
                    : turn
                      ? 'Белые сдались'
                      : 'Чёрные сдались'
              show()
            })
            action('Вернуться', show)
          })
      }
      if (clock && !end) add('p', 'Контроль ' + clock.label + ' · Часы идут и вне стола.')
      if (!clock && !end && moves.length)
        action('Вернуть ход', () => {
          g.undo()
          if (cpu) g.undo()
          sel = ''
          show()
        })
      action('Новая партия', () => {
        if (!moves.length || end) return chess(mode, 0, true)
        screen('Начать заново?', 'Текущая позиция будет потеряна.')
        action('Начать заново', () => chess(mode, 0, true))
        action('Продолжить', show)
      })
    }
    back()
  }
  show()
}
function watchDemo() {
  let i = 0,
    line = historyLog.length ? historyLog[0] : 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#'.split(' ')
  function replay() {
    let g = new Chess()
    line.slice(0, i).forEach((m) => g.move(m))
    screen(
      historyLog.length ? 'Повтор партии' : 'Учебная партия',
      i +
        ' / ' +
        line.length +
        '  ·  ' +
        (g.isCheckmate() ? 'Мат' : line[i - 1] || 'Начальная позиция'),
    )
    board(g)
    if (i < line.length)
      action('Следующий ход', () => {
        i++
        replay()
      })
    if (i)
      action('Предыдущий ход', () => {
        i--
        replay()
      })
    back()
  }
  replay()
}
function archive() {
  screen(
    'Мои партии',
    historyLog.length
      ? 'Последние завершённые партии на этом устройстве'
      : 'Сыграй до конца партию вдвоём или с компьютером.',
  )
  historyLog.forEach((line, i) =>
    action('Партия ' + (historyLog.length - i) + '  ·  ' + line.slice(0, 4).join(' '), () => {
      let n = line.length
      function draw() {
        let g = new Chess()
        line.slice(0, n).forEach((m) => g.move(m))
        screen(
          getOpeningName(line) || 'Просмотр',
          n + ' / ' + line.length + '   ' + line.slice(max(0, n - 4), n).join(' '),
        )
        board(g)
        if (n)
          action('Назад на ход', () => {
            n--
            draw()
          })
        if (n < line.length)
          action('Вперёд', () => {
            n++
            draw()
          })
        action('Все партии', archive)
        back()
      }
      draw()
    }),
  )
  back()
}
function home() {
  let name = active.name
  if (name === 'Гонки') {
    screen('Гонки', 'Два маршрута · Закат и ночь · Погода на выбор')
    action('Горное ралли', garage)
    action('Свободная езда', () => arc.choose('drive'))
    return
  }
  if (name === 'Забег') {
    screen('Бег по крышам', 'Третий этаж · Зимний город')
    action('Начать забег', забегСтарт)
    action('Карта этажа', () => directory(2))
    return
  }
  if (active.i > 18) {
    screen('Галерея', 'Третий этаж · Зона отдыха')
    action('Карта этажа', () => directory(2))
    return
  }
  if (name === 'Воздушный бой') {
    screen(name, '60 × 60 км · 3 миссии и совместный свободный полёт')
    action('Войти в ангар', sortie)
    action('Карта этажа', () => directory(2))
    return
  }
  if (name === 'Клуб') return lounge()
  if (name === 'Задачи') return tasks()
  if (name === 'Тренер') return trainers()
  if (name === 'Обучение') return courses()
  if (name === 'Друзья') return friends()
  if (['Онлайн', 'Дуэли'].includes(name)) return visit(() => people('Здесь'))
  if (name === 'Профиль') return visit(myself)
  if (name === 'Партии') return visit(tables)
  if (name === 'Школа') return courses()
  if (name === 'Рейтинг')
    return visit(() => {
      lobby(
        'Результаты комнаты',
        'Завершённые открытые партии за последний час. Рейтинг Эло школы не меняется.',
      )
      schoolPage('Рейтинг школы', '/leaderboard')
      if (net.рейтингШколы) {
        const блок = add('div')
        блок.className = 'рейтингШколы'
        add('h3', 'Рейтинг школы · Эло', null, блок)
        const ждет = add('p', 'Загружаем…', null, блок)
        net
          .рейтингШколы(20)
          .then((ряды) => {
            if (!блок.isConnected) return
            ждет.remove()
            for (const с of ряды) {
              const строка = add('div', '', null, блок)
              строка.className = 'рейтингСтрока'
              add('b', ['🥇', '🥈', '🥉'][с.место - 1] || String(с.место), null, строка)
              add('span', с.имя, null, строка)
              add('em', с.эло + ' Эло', null, строка)
            }
            if (!ряды.length) add('p', 'Пока нет данных.', null, блок)
          })
          .catch(() => {
            if (блок.isConnected) ждет.textContent = 'Не удалось загрузить рейтинг школы.'
          })
      }
      const points = new Map()
      for (let g of state.games.filter(
        (g) => g.end && g.public && g.end.indexOf('остановлена') === -1,
      )) {
        const draw = g.end.includes('Ничья'),
          white = g.end.includes('Победа белых') || g.end.includes('Чёрные сдались')
        for (let j of [0, 1]) {
          let id = j ? g.b : g.w
          points.set(id, (points.get(id) || 0) + (draw ? 0.5 : white === !j ? 1 : 0))
        }
      }
      for (let [id, n] of [...points].sort((a, b) => b[1] - a[1]))
        if (who(id)) personRow(who(id), 'Очки · ' + n)
      if (!points.size) add('p', 'Здесь появятся результаты первой открытой партии.')
      action('Смотреть партии', tables)
      action('К игрокам', () => people())
    })
  if (name === 'Магазин') return showcase()
  if (name === 'Турниры' && net.турниры) return visit(() => турнирыШколы())
  const desc = {
    Магазин:
      'Каталог школы и оплата коинами доступны после подключения к аккаунту. Предметы на полках выставочные.',
    Онлайн: 'Для поиска соперника нужен сервер школы. Пока доступна тренировка с компьютером.',
    Друзья: 'Список друзей и приглашения требуют входа в аккаунт. Можно сыграть за одним экраном.',
    Турниры:
      'Расписание и регистрация доступны в сети школы. Здесь можно размяться перед турниром.',
    Рейтинг: 'Рейтинг Эло загружается из профиля школы. Локальные партии его не меняют.',
    Профиль:
      'На устройстве   ·   Монеты ' +
      saved.size +
      '/20   ·   Решено задач ' +
      solved +
      '   ·   Партий в архиве ' +
      historyLog.length,
    Тренер: 'Самостоятельная тренировка с простым компьютерным соперником. Ты играешь белыми.',

    Школа: 'Шахматная школа «Ход Конём»   ·   Выбери раздел для самостоятельных занятий.',
    Дуэли: 'Локальная дуэль за одним экраном. Сетевые вызовы требуют входа.',
    Анализ: 'Проверяй варианты на доске, возвращай ходы и изучай названия дебютов.',
    Вдвоём: 'По очереди выбирайте фигуру и поле на одном устройстве.',
  }
  screen(name, desc[name] || 'Выбери занятие')
  if (name === 'Турниры') schoolPage('Турниры школы', '/tournaments')
  if (name === 'Анализ') schoolPage('Анализ партий школы', '/analysis')
  const opts = {
    Клуб: 'ctm',
    Магазин: 's',
    Обучение: 'lm',
    Онлайн: 'c',
    Вдвоём: 't',
    Тренер: 'cm',
    Друзья: 't',
    Профиль: 'pa',
    Турниры: 'mt',
    Задачи: 'm',
    Анализ: 'ba',
    Рейтинг: 'a',
    Партии: 'at',
    Дуэли: 'tm',
    Библиотека: 'la',
    Школа: 'lm',
  }
  let actions = {
    c: ['Играть с компьютером', () => levels()],
    t: ['Играть вдвоём', () => chess('Вдвоём')],
    m: ['Мат в один ход', () => tasks()],
    b: ['Свободная доска', () => chess('Свободная доска')],
    l: ['Изучить дебюты', study],
    a: ['Мои партии', archive],
    p: [
      'Сменить персонажа',
      () => {
        panel.close()
        $('profile').click()
      },
    ],
    s: [
      'Как купить товар',
      () => {
        screen(
          'Магазин школы',
          'В основном приложении выбери товар в наличии, посмотри цену и подтверди покупку. Доступ ученика и баланс проверяет школа. Скины появятся позже.',
        )
        back()
      },
    ],
    h: [
      'Проверить этажи',
      () => {
        screen('Осталось найти')
        ;[0, 1, 2].forEach((l) =>
          add(
            'p',
            l +
              1 +
              ' этаж   ·   ' +
              spots.filter(([f], i) => f === l && !saved.has(i)).length +
              ' монет',
          ),
        )
        action('Продолжить поиск', () => panel.close())
        back()
      },
    ],
  }
  if (opts[name]) for (let k of opts[name]) action(...actions[k])
}
$('quick').onclick = () => {
  unlock()
  active = rooms[6]
  panel.showModal()
  встретит(active)
  lounge()
}
$('map').onclick = () => {
  unlock()
  active = rooms[6]
  panel.showModal()
  directory(level)
}
$('short').onclick = $('quick').onclick
let подъем = 0
function frame(now) {
  if (
    arc.active() ||
    panel.open ||
    !playing ||
    document.hidden ||
    $('flight') ||
    $('racing') ||
    забегИдет
  ) {
    last = now
    следующийКадр = 0
    return requestAnimationFrame(frame)
  }
  if (now + 0.8 < следующийКадр) return requestAnimationFrame(frame)
  следующийКадр = следующийКадр ? Math.max(следующийКадр + период, now - период + 1) : now + период
  let dt = min(0.135, max(0, (now - last) / 1000))
  const кадрДт = dt
  last = now
  if (!manualQuality && reflections && playing) {
    slowFrames = dt > 0.073 ? slowFrames + 1 : 0
    if (slowFrames >= 9) reflection(false)
  }
  if (playing && !r.draw && качество.учет(dt, период)) onresize()
  animateRooms(now, dt)
  if (playing) {
    while (dt > 0.00001) {
      let d = min(0.016, dt)
      tick(d)
      dt -= d
    }
    const подъемЦель = stair < 0 ? подъемВМире(x, y, level) : 0
    подъем += (подъемЦель - подъем) * min(1, кадрДт * 11)
    contact.visible = stair < 0
    contact.position.set(x, y, z + 0.05 + подъем)
    contact.material.opacity = 1 - jump * 0.5
    proximity()
    hero.position.set(x, y, z + jump + 0.022 + подъем)
    hero.rotation.z = face
    const этаж = stair < 0 ? level + 1 + ' этаж' : stair + 1 + ' ↔ ' + (stair + 2)
    if ($('floor').textContent !== этаж) $('floor').textContent = этаж
    sh.uniforms.player.value.set(x, y)
    const inside = min(1, max(0, (hypot(x, y) - 24) / 2.5)),
      tilt = min(1.03, pitch + (wide ? 0.26 : 0) + (auto ? inside * (wide ? 0.14 : 0.29) : 0))
    const p = new V(x, y, z + 1.44 + jump * 0.66 + подъем)
    const target = new V(sin(yaw) * cos(tilt), cos(yaw) * cos(tilt), -sin(tilt))
    let dist = wide ? (c.aspect < 1 ? 6.15 : 5.65) : c.aspect < 1 ? 5.4 : 4.55
    if (inside > 0 && cos(yaw + local(x, y, level).R.v) > 0.68)
      dist = min(dist, 3.55 + max(0, hypot(x, y) - 28) * 0.33)
    for (let l = 0.12; l < dist; l += 0.12) {
      let a = x - l * target.x,
        b = y - l * target.y,
        d = hypot(a, b)
      if (
        (stair < 0 &&
          abs(abs(a) - 13.5) < 1.62 &&
          abs(b) < 11.4 &&
          abs((b + 11.4) / 2.85 - 1.5 - l * sin(tilt)) < 0.53 &&
          level < 2) ||
        barrier(a, b, true, p.z - z + l * sin(tilt)) ||
        d < 3.97 ||
        trees.some(([u, v, h]) => abs(h - z) < 1 && hypot(a - u, b - v) < 1.13) ||
        pillar(a, b, level, 0.76)
      ) {
        dist = max(0.08, l - 0.12)
        break
      }
    }
    // При препятствии приблизить сразу, возвращать дистанцию плавно.
    удаление = !удаление || dist < удаление ? dist : удаление + (dist - удаление) * (1 - Math.exp(-7 * кадрДт))
    dist = удаление
    c.position.copy(p).addScaledVector(target, -dist)
    if (stair >= 0) c.position.z -= cos(yaw) * dist * 0.29
    c.position.z = max(c.position.z, p.z - 0.93)
    c.lookAt(p.x, p.y, p.z + (wide ? dist * 0.145 : min(dist * 0.16, 0.38 + inside * 0.29)))
    hero.visible = dist > 2.15
  } else {
    c.position.set(-5, -17, 3.1)
    c.lookAt(c.aspect > 1 ? -9 : 0, 0, 5.3)
  }
  if (!playing) contact.visible = false
  if (!playing && idle) return requestAnimationFrame(frame)
  idle = !playing
  rotor.rotation.z = playing ? (max(0, now - began - 1200) * 0.001 * pi) / 7 : -0.25
  for (let [i, o] of coins.entries()) {
    o.rotation.z = now * 0.002 + i
    o.position.z = spots[i][0] * 8 + 1 + 0.15 * sin(now * 0.003 + i)
  }
  if (r.draw) {
    шагЖителей(жители, min(0.1, dt || 0.016), Math.random, trees, { x, y, z })
    r.draw(x, y, level, rooms, [...(state?.users || []), ...жители], coins, spots, trees, state?.me)
    requestAnimationFrame(frame)
    return
  }
  updatePlayers(now, Math.min(0.1, Math.max(0.016, (now - (frame.t || now)) / 1000)))
  frame.t = now
  отсечь(c, reflections)
  r.render(s, c)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
