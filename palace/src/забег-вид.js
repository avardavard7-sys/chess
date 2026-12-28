import { создатЗабег, ДЛИНА } from './забег.js'
import { оснастит } from './ведущий.js'
import { экспресс } from './экспресс.js'

const ОФОРМЛЕНИЕ = `
#забег{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;background:#75caed;color:white;position:fixed;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font:650 15px/1.25 system-ui,sans-serif;isolation:isolate;--край:max(14px,env(safe-area-inset-left),env(safe-area-inset-right))}
#забег *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#забег [hidden]{display:none!important}
#забег canvas,#забег .блик{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0}
#забег .блик{pointer-events:none;background:radial-gradient(ellipse at 50% 30%,transparent 53%,#181d522f 100%)}
#забег button{display:flex;align-items:center;justify-content:center;font:inherit;font-weight:850;cursor:pointer;color:white;background:#082641d9;border:1px solid #ecfbff64;border-radius:14px;padding:8px 14px;min-height:44px;touch-action:none;box-shadow:0 4px 0 #0a153575}
#забег button:active{transform:translateY(2px);background:#ffca44;color:#112437;box-shadow:none}
#забег .верх{position:absolute;left:var(--край);right:var(--край);top:max(10px,env(safe-area-inset-top));display:flex;gap:9px;align-items:center;font-variant-numeric:tabular-nums}
#забег .путь{flex:1;max-width:350px;margin:auto;display:grid;gap:4px;justify-items:center;color:white;text-shadow:0 2px 3px #041b32,0 0 6px #041b32}
#забег .путь i{display:block;width:100%;height:8px;border-radius:10px;overflow:hidden;background:#092439d9;box-shadow:0 0 0 1px #ffffffa0}
#забег .путь b{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,#14e3c3,#fff692)}
#забег .счет{background:#092440e6;border:1px solid #b4f8ff70;border-radius:14px;padding:10px 14px;white-space:nowrap;box-shadow:0 2px 0 #0a153566}
#забег .деньги{color:#ffdb55;font-weight:950;font-size:17px}
#забег .близко{background:#c13340}
#забег .ручки{position:absolute;left:var(--край);right:var(--край);bottom:max(18px,env(safe-area-inset-bottom));display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none}
#забег .ручки div{display:flex;gap:9px;pointer-events:auto}
#забег .ручки button{padding:0;font-size:26px;width:clamp(48px,7vw,70px);aspect-ratio:1;border-radius:35%;background:#0f334997;border:2px solid #ffffffa3;text-shadow:0 2px 4px #08263d}
#забег .ручки button:active{background:#009f98}
#забег .ручки button:before{content:'';width:44%;aspect-ratio:1;background:white;clip-path:polygon(50% 0,100% 48%,83% 65%,62% 44%,62% 100%,38% 100%,38% 44%,17% 65%,0 48%);transform:rotate(var(--dir))}
#забег .стоп:before{content:'';width:6px;height:17px;border-inline:5px solid white}
#забег .жизни{display:flex;gap:4px;align-items:center}
#забег .жизни i{display:inline-block;width:19px;height:18px;background:#ff4e69;clip-path:polygon(50% 100%,5% 50%,0 31%,5% 15%,19% 3%,35% 3%,50% 17%,65% 3%,81% 3%,95% 15%,100% 31%,95% 50%)}
#забег .жизни .нет{background:#496276}
#забег .деньги:before{display:inline-block;content:'';width:13px;height:13px;vertical-align:-1px;border-radius:50%;background:linear-gradient(140deg,#fff392,#ffa20a);box-shadow:0 0 0 2px #ffbc29,inset 0 0 0 2px #c67210;margin-right:8px}
#забег .бонус{position:absolute;left:var(--край);bottom:calc(max(18px,env(safe-area-inset-bottom)) + clamp(48px,7vw,70px) + 13px);font-size:13px;gap:6px}
#забег .бонус.готов{background:#086954;border:2px solid #84ffbf}
#забег .весть{position:absolute;top:21%;left:50%;transform:translateX(-50%);font-size:clamp(15px,3vw,26px);font-weight:900;text-shadow:0 2px 3px #142536,0 0 10px #05223f;pointer-events:none;white-space:nowrap}
#забег .окно{position:absolute;inset:0;display:flex;align-items:center;padding:0 max(5vw,var(--край));background:linear-gradient(90deg,#061f3afa 0%,#072542db 25%,#08204200 65%);overflow:auto}
#забег .лист{display:grid;gap:12px;width:min(38vw,385px);margin:auto 0;padding:15px 0}
#забег .лист h2{font-family:system-ui,sans-serif;font-size:clamp(29px,5vw,66px);font-weight:1000;font-style:italic;line-height:1;letter-spacing:-.045em;text-transform:uppercase;margin:0;text-shadow:0 4px 0 #084875,0 7px 14px #00182c66}
#забег .лист small{font-weight:950;letter-spacing:.16em;color:#80ffe4;font-size:12px}
#забег .лист p{margin:0;color:#f5fbff;font-size:14px;line-height:1.45;text-shadow:0 1px 4px #142b47}
#забег .пара{display:flex;gap:9px}
#забег .пара button{flex:1;padding:6px 4px}
#забег button.главная{background:linear-gradient(#ffe673,#ffac1a);box-shadow:0 4px 0 #c66210,0 8px 17px #0a1d37a6;color:#18213c;border:1px solid #fff19b;font-size:18px;min-height:50px}
#забег button.домой{background:none;border:0;box-shadow:none;justify-self:start;padding-left:0;color:#daf4ff}
@media(max-height:490px){#забег .лист{gap:8px;width:min(44vw,355px)}#забег .лист p{font-size:12px}#забег button.домой{min-height:34px}#забег .лист h2{font-size:32px}}
@media(orientation:landscape) and (max-height:380px){
  #забег .лист{gap:6px;width:min(49vw,365px);padding:7px 0}
  #забег .лист small{font-size:10px;letter-spacing:.1em}
  #забег .лист p{line-height:1.25}
  #забег .лист h2{font-size:28px}
  #забег button.главная{min-height:44px}
  #забег button.домой{min-height:40px}
}
#забег .окно{touch-action:pan-y;overscroll-behavior:contain}
@media(orientation:portrait){#забег .окно{align-items:flex-end;background:linear-gradient(0deg,#041c34 12%,#072542e8 34%,#08204200 62%)}#забег .лист{width:100%;margin:0 auto;gap:8px}#забег .верх{gap:4px;font-size:12px}#забег .верх .счет{padding:9px 7px;font-size:13px}#забег .лист h2{font-size:39px}}
`
export function запуститЗабег({
  T,
  облик,
  свой = 0,
  чужой = 3,
  соперник = 'Соперник',
  слабое = false,
  выход,
}) {
  const узел = (тег, класс, текст, родител) => {
    const э = document.createElement(тег)
    if (класс) э.className = класс
    if (текст) э.textContent = текст
    родител?.append(э)
    return э
  }
  const окно = document.createElement('dialog')
  окно.id = 'забег'
  узел('style', '', ОФОРМЛЕНИЕ, окно)
  const холст = узел('canvas', '', '', окно),
    блик = узел('div', 'блик', '', окно),
    верх = узел('div', 'верх', '', окно),
    пауза = узел('button', 'стоп', '', верх),
    монеты = узел('div', 'счет деньги', '', верх),
    путь = узел('div', 'путь', '', верх),
    метры = узел('span', '', '', путь),
    линия = узел('b', '', '', узел('i', '', '', путь)),
    отрыв = узел('div', 'счет', '', верх),
    весть = узел('div', 'весть', '', окно),
    бонус = узел('button', 'бонус', '', окно),
    ручки = узел('div', 'ручки', '', окно),
    левые = узел('div', '', '', ручки),
    правые = узел('div', '', '', ручки),
    меню = узел('div', 'окно', '', окно),
    лист = узел('div', 'лист', '', меню)
  пауза.setAttribute('aria-label', 'Пауза')
  окно.setAttribute('aria-label', 'Забег · Экспресс короны')
  document.body.append(окно)
  document.body.classList.add('вЗабеге')
  окно.showModal()
  окно.addEventListener('cancel', (e) => e.preventDefault())
  окно.oncontextmenu = (e) => e.preventDefault()
  let render
  try {
    render = new T.WebGLRenderer({
      canvas: холст,
      antialias: !слабое,
      powerPreference: 'high-performance',
    })
  } catch {
    окно.remove()
    document.body.classList.remove('вЗабеге')
    выход?.('нет графики')
    return null
  }
  const мир = new T.Scene(),
    камера = new T.PerspectiveCamera(51, 1, 0.12, 210)
  мир.background = new T.Color(0x48c3fa)
  мир.fog = new T.Fog(0xffefd9, 12, слабое ? 74 : 108)
  render.toneMapping = T.ACESFilmicToneMapping
  render.toneMappingExposure = 1.02
  const sun = new T.DirectionalLight(0xffebc2, 2.48)
  sun.position.set(-8, 16, -4)
  sun.target.position.set(0, 0, -10)
  мир.add(new T.HemisphereLight(0xe1f4ff, 0xffddcb, 1.74), sun, sun.target)
  if (!слабое) {
    render.shadowMap.enabled = true
    render.shadowMap.type = T.PCFShadowMap
    sun.castShadow = true
    Object.assign(sun.shadow.camera, {
      left: -14,
      right: 14,
      top: 19,
      bottom: -15,
      near: 0.2,
      far: 47,
    })
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.022
    sun.shadow.bias = -0.00035
  }
  const улица = экспресс(T, мир, слабое)
  const тени = document.createElement('canvas')
  тени.width = тени.height = 64
  const ctx = тени.getContext('2d'),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#0b0e29bd')
  g.addColorStop(1, '#0b0e2900')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const пятно = new T.CanvasTexture(тени)
  function бегун(номер) {
    const с = оснастит(T, облик(номер)),
      опора = new T.Group(),
      поворот = new T.Group()
    поворот.rotation.order = 'YXZ'
    поворот.rotation.y = Math.PI
    поворот.rotation.x = -Math.PI / 2
    поворот.scale.setScalar(0.36)
    поворот.add(с.тело)
    опора.add(поворот)
    for (const н of с.ноги)
      н.userData.side ||= new T.Box3().setFromObject(н).getCenter(new T.Vector3()).x < 0 ? -1 : 1
    const materials = new Map()
    опора.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = !слабое
      if (!materials.has(o.material)) {
        const mat = o.material.clone()
        mat.onBeforeCompile = (h) => {
          h.fragmentShader = h.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
 float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
 outgoingLight+=vec3(.21,.115,.043)*rim;
 #include <opaque_fragment>`,
          )
        }
        materials.set(o.material, mat)
      }
      o.material = materials.get(o.material)
    })
    const тень = new T.Mesh(
      new T.PlaneGeometry(1.74, 1.38),
      new T.MeshBasicMaterial({ map: пятно, transparent: true, depthWrite: false }),
    )
    тень.rotation.x = -Math.PI / 2
    мир.add(опора, тень)
    return { с, опора, тень, materials }
  }
  const я = бегун(свой),
    он = бегун(чужой)
  const щит = new T.Mesh(
    new T.SphereGeometry(1.16, 18, 12),
    new T.MeshBasicMaterial({
      color: 0x48ffee,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  )
  я.опора.add(щит)
  щит.position.y = 0.94
  const кольцо = new T.Mesh(
    new T.TorusGeometry(0.85, 0.038, 6, 36),
    new T.MeshBasicMaterial({ color: 0x83fff5 }),
  )
  кольцо.rotation.x = Math.PI / 2
  кольцо.position.y = 0.24
  я.опора.add(кольцо)
  function поза({ с, опора, тень }, x, z, земля, y, фаза, низ, крен) {
    const шаг = Math.sin(фаза),
      вВоздухе = y > 0.08
    for (const н of с.ноги) {
      const знак = н.userData.side
      н.rotation.x = низ ? 0.4 : вВоздухе ? 0.16 + знак * 0.65 : знак * шаг * 0.93
    }
    for (const { узел, сторона } of с.руки) {
      узел.rotation.x = низ ? -0.4 : вВоздухе ? -сторона * 0.94 : 0.24 - сторона * шаг * 0.95
      узел.rotation.y = сторона * (вВоздухе ? 0.52 : 0.13)
    }
    с.тело.rotation.x = низ ? -1.38 : 0.16
    с.тело.rotation.z = низ ? 0 : шаг * 0.087
    с.тело.position.z = низ ? 0.82 : шаг * шаг * 0.46
    опора.rotation.z = крен
    опора.rotation.y = -крен * 0.6
    опора.position.set(x, земля + y + 0.086, z)
    тень.position.set(x, земля + 0.115, z)
    тень.scale.setScalar(1 + Math.min(0.65, y * 0.42))
    тень.material.opacity = 1 / (1 + y)
  }
  const искры = new T.InstancedMesh(
    new T.OctahedronGeometry(0.055),
    new T.MeshBasicMaterial({ color: 0xffeb62 }),
    32,
  )
  искры.frustumCulled = false
  мир.add(искры)
  const m = new T.Matrix4(),
    частицы = []
  const пример = создатЗабег({ зерно: 15 })
  пример.поз = 13
  пример.монета = 7
  let забег = null,
    кадр,
    закрыт = false,
    прошлый = 0,
    масштаб = 1,
    среднее = 0.016,
    таймер = 0,
    наклон = 0,
    центр = 0,
    уровень = 0,
    сек = 0,
    касание,
    двойной = -1000,
    до = 0
  function размер() {
    const w = окно.clientWidth || innerWidth,
      h = окно.clientHeight || innerHeight
    render.setPixelRatio(
      Math.min(
        devicePixelRatio || 1,
        слабое ? 1.15 : 1.7,
        Math.sqrt((слабое ? 710000 : 1700000) / (w * h)),
      ) * масштаб,
    )
    render.setSize(w, h, false)
    камера.aspect = w / h
    камера.fov = камера.aspect < 1 ? Math.min(84, 58 / Math.sqrt(камера.aspect)) : 51
    камера.updateProjectionMatrix()
    if (забег && !меню.hidden) вид(0)
  }
  function вид(dt) {
    const с = забег || пример,
      t = забег ? с.время : сек,
      portrait = камера.aspect < 1
    улица(с, t)
    const x = с.x
    const follow = 1 - Math.exp(-dt * 10)
    центр += (x - центр) * follow
    наклон += ((x - центр) * -0.17 - наклон) * follow
    уровень += (с.высота + с.y * 0.36 - уровень) * (1 - Math.exp(-dt * 8))
    const фаза = забег ? с.поз * 1.06 : t * 0.65
    поза(я, x, 0, с.высота, с.y, фаза, с.подкат > 0, наклон)
    if (!забег) {
      я.опора.rotation.y = 2.99
      я.с.тело.rotation.x = 0.018
      я.с.тело.position.z = 0.025 * Math.sin(t * 2)
      for (const н of я.с.ноги) н.rotation.x = 0
      for (const р of я.с.руки) р.узел.rotation.x = 0.045 * Math.cos(t * 2)
    }
    щит.visible = кольцо.visible = с.щит > 0
    он.опора.visible = он.тень.visible =
      !!забег && с.роль !== 'марафон' && (с.роль === 'догоняю' || с.отрыв < 3.9)
    const ч = с.соперник
    if (он.опора.visible)
      поза(он, ч.x, с.роль === 'бегу' ? с.отрыв : -с.отрыв, 0, ч.y, фаза + 0.9, ч.подкат > 0, 0)
    искры.count = 0
    for (let i = частицы.length - 1; i >= 0; i--) {
      const p = частицы[i],
        age = t - p.t
      if (age > 0.31) {
        частицы.splice(i, 1)
        continue
      }
      искры.setMatrixAt(
        искры.count++,
        m.makeTranslation(p.x + age * p.dx, p.y + age * p.dy - age * age * 8, age * 4),
      )
    }
    искры.instanceMatrix.needsUpdate = true
    if (!забег) {
      камера.position.set(portrait ? 1 : 2.22, portrait ? 1.52 : 1.94, portrait ? 3.75 : 4.54)
      камера.lookAt(portrait ? -0.62 : -4.92, portrait ? -0.4 : 1.43, -3)
    } else {
      const bob = 0.026 * Math.cos(фаза * 2)
      const shake = Math.max(0, с.сбой - 0.82)
      камера.position.set(
        центр * 0.71 + shake * 0.45 * Math.sin(t * 86),
        3.36 + уровень + bob,
        portrait ? 7.9 : 6.83,
      )
      камера.lookAt(центр * 0.33, уровень * 0.63 + 0.63, -7.86)
      камера.rotateZ(наклон * 0.091)
    }
    render.render(мир, камера)
  }
  function известие(msg, срок = 1.25) {
    весть.textContent = msg
    до = забег.время + срок
  }
  function текст(el, v) {
    if (el.textContent !== v) el.textContent = v
  }
  function приборы() {
    const с = забег,
      длинный = с.роль === 'марафон',
      метр = Math.floor(с.поз)
    текст(метры, метр + ' м' + (длинный ? '' : ' / ' + ДЛИНА))
    линия.style.transform =
      'scaleX(' + (длинный ? (метр % 1000) / 1000 : Math.min(1, метр / ДЛИНА)) + ')'
    отрыв.classList.toggle('жизни', длинный)
    if (длинный) {
      if (отрыв.childElementCount !== 3) {
        отрыв.replaceChildren()
        for (let i = 0; i < 3; i++) узел('i', '', '', отрыв)
      }
      for (let i = 0; i < 3; i++) отрыв.children[i].classList.toggle('нет', i >= с.жизни)
      if (отрыв.ariaLabel !== 'Жизни ' + с.жизни) отрыв.ariaLabel = 'Жизни ' + с.жизни
    } else {
      отрыв.removeAttribute('aria-label')
      текст(отрыв, (с.роль === 'бегу' ? 'Отрыв ' : 'До цели ') + Math.round(с.отрыв) + ' м')
    }
    отрыв.classList.toggle(
      'близко',
      длинный ? с.жизни < 2 : с.роль === 'бегу' ? с.отрыв < 4 : с.отрыв > 16,
    )
    текст(монеты, с.монет + (с.магнит ? '  ·  Магнит ' + Math.ceil(с.магнит) : ''))
    текст(
      бонус,
      с.щит
        ? 'Щит · ' + Math.ceil(с.щит) + ' с'
        : с.заряд === 25
          ? 'Включить щит'
          : 'Щит  ' + с.заряд + '/25',
    )
    бонус.classList.toggle('готов', с.заряд === 25 || с.щит > 0)
    for (const e of с.события) {
      if (e.вид === 'удар') {
        блик.animate(
          [{ boxShadow: 'inset 0 0 90px #ff2828ef' }, { boxShadow: 'inset 0 0 0 #ff282800' }],
          470,
        )
        известие('Столкновение!', 0.7)
      } else if (e.вид === 'монета') {
        for (let i = 0; i < 6 && частицы.length < 32; i++)
          частицы.push({
            x: с.x,
            y: с.y + с.высота + 1,
            t: с.время,
            dx: Math.sin(i * 5) * 3.2,
            dy: 2 + Math.cos(i * 5) * 4,
          })
      } else if (e.вид === 'магнит') известие('Магнит · 6 секунд')
      else if (e.вид === 'щит') известие('Щит включён')
      else if (e.вид === 'спасён') известие('Щит спас тебя!')
    }
    с.события.length = 0
    if (с.время >= до) {
      const row = с.трасса.ряды[с.ряд],
        d = row?.z - с.поз
      let hint = ''
      if (
        с.поз < 160 &&
        с.ряд < 5 &&
        d < (с.ряд === 1 || с.ряд === 2 ? с.скорост * 0.63 : 17) &&
        d > 0
      )
        hint = ['Между вагонами', 'Прыжок', 'Подкат', 'Следуй за монетами', 'По трапу на крышу'][
          с.ряд
        ]
      текст(весть, hint)
    }
  }
  function цикл(now) {
    if (закрыт) return
    кадр = requestAnimationFrame(цикл)
    const dt = Math.max(0, Math.min(0.2, (now - прошлый) / 1000))
    прошлый = now
    if (document.hidden || (забег && !меню.hidden)) return
    сек += dt
    if (забег) {
      забег.шаг(dt)
      приборы()
      if (забег.итог) конец()
    }
    вид(dt)
    среднее += (dt - среднее) * 0.055
    таймер += dt
    if (таймер > 2) {
      таймер = 0
      const next = Math.min(
        1,
        Math.max(0.64, масштаб + (среднее > 0.032 ? -0.12 : среднее < 0.019 ? 0.06 : 0)),
      )
      if (next !== масштаб) {
        масштаб = next
        размер()
      }
    }
  }
  function играть() {
    меню.hidden = true
    ручки.hidden = верх.hidden = бонус.hidden = весть.hidden = false
    прошлый = performance.now()
    приборы()
  }
  function старт(роль = 'марафон') {
    забег = создатЗабег({ зерно: Math.floor(Math.random() * 1e9), роль })
    частицы.length = 0
    уровень = наклон = центр = 0
    двойной = -1000
    известие('Свайп или стрелки', 1)
    играть()
  }
  function кнопка(куда, имя, действие, класс = '') {
    const el = узел('button', класс, имя, куда)
    el.onclick = действие
    return el
  }
  function экран(title, body, игра = false) {
    касание = null
    лист.replaceChildren()
    меню.hidden = false
    ручки.hidden = верх.hidden = бонус.hidden = весть.hidden = true
    узел('small', '', 'ХОД КОНЁМ   /   ЭКСПРЕСС КОРОНЫ', лист)
    узел('h2', '', title, лист)
    узел('p', '', body, лист)
    if (игра) {
      кнопка(лист, 'Продолжить', играть, 'главная')
      кнопка(лист, 'Начать заново', () => старт(забег.роль))
    } else {
      const repeat = забег?.роль
      кнопка(лист, repeat ? 'Ещё раз' : 'На рекорд', () => старт(repeat || 'марафон'), 'главная')
      if (!repeat) {
        const pair = узел('div', 'пара', '', лист)
        кнопка(pair, 'Убегать', () => старт('бегу'))
        кнопка(pair, 'Догонять', () => старт('догоняю'))
        узел(
          'p',
          '',
          'Свайп или стрелки. Вверх — прыжок, вниз — подкат. Собери 25 монет и включи щит двойным касанием.',
          лист,
        )
      }
    }
    if (забег) кнопка(лист, 'Выбрать режим', выбор)
    кнопка(лист, 'Во дворец', закрыть, 'домой')
  }
  function выбор() {
    забег = null
    частицы.length = 0
    экран(
      'Забег',
      'На рекорд — три жизни. Погоня — 1 200 м. На крыши вагонов ведут трапы.',
    )
  }
  function стоп() {
    if (забег && меню.hidden)
      экран('Пауза', Math.floor(забег.поз) + ' м   ·   Монеты ' + забег.монет, true)
  }
  function конец() {
    const с = забег,
      d = Math.floor(с.поз),
      итог = d + ' м   ·   Монеты ' + с.монет + '   ·   ' + Math.round(с.время) + ' с'
    if (с.роль === 'марафон') {
      let рекорд = 0
      try {
        рекорд = Number(localStorage.getItem('hk.runner.best')) || 0
        localStorage.setItem('hk.runner.best', String(Math.max(d, рекорд)))
      } catch {}
      экран(
        d > рекорд ? 'Рекорд!' : 'Финиш',
        итог + '   ·   Лучший забег на устройстве ' + Math.max(d, рекорд) + ' м',
      )
    } else
      экран(
        с.итог === 'победа' ? 'Победа!' : с.роль === 'бегу' ? 'Тебя догнали' : 'Цель ушла',
        итог + '   ·   Соперник — ' + соперник,
      )
  }
  function закрыть() {
    if (закрыт) return
    закрыт = true
    cancelAnimationFrame(кадр)
    removeEventListener('keydown', клавиша, true)
    removeEventListener('resize', размер)
    document.removeEventListener('visibilitychange', скрыто)
    мир.remove(я.опора, он.опора)
    // Материалы и геометрия аватаров принадлежат дворцу.
    for (const кто of [я, он]) {
      for (const mat of кто.materials.values()) mat.dispose()
      кто.с.рот.geometry.dispose()
    }
    мир.add(щит, кольцо)
    const owned = new Set()
    мир.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      if (o.isMesh) {
        owned.add(o.geometry)
        owned.add(o.material)
        if (o.material.map) owned.add(o.material.map)
      }
    })
    for (const res of owned) res.dispose()
    sun.shadow.dispose()
    render.dispose()
    render.forceContextLoss?.()
    окно.close()
    окно.remove()
    document.body.classList.remove('вЗабеге')
    выход?.()
  }
  const ход = {
    влево: () => забег.влево(),
    вправо: () => забег.вправо(),
    прыжок: () => забег.прыжок(),
    подкат: () => забег.скольжение(),
    щит: () => забег.включитьЩит(),
  }
  const keys = {
    ArrowLeft: 'влево',
    KeyA: 'влево',
    ArrowRight: 'вправо',
    KeyD: 'вправо',
    ArrowUp: 'прыжок',
    KeyW: 'прыжок',
    Space: 'прыжок',
    ArrowDown: 'подкат',
    KeyS: 'подкат',
    KeyE: 'щит',
  }
  function клавиша(e) {
    const дело = keys[e.code]
    if (!дело && !['Escape', 'KeyP'].includes(e.code)) return
    e.stopPropagation()
    if (!меню.hidden && дело) return
    e.preventDefault()
    if (e.repeat) return
    if (дело) ход[дело]()
    else if (меню.hidden) стоп()
    else if (забег && !забег.итог) играть()
    else закрыть()
  }
  for (const [знак, дело, куда] of [
    ['←', 'влево', левые],
    ['→', 'вправо', левые],
    ['↓', 'подкат', правые],
    ['↑', 'прыжок', правые],
  ]) {
    const btn = узел('button', '', '', куда)
    btn.style.setProperty('--dir', { '←': -90, '→': 90, '↓': 180, '↑': 0 }[знак] + 'deg')
    btn.setAttribute('aria-label', дело)
    btn.onpointerdown = (e) => {
      e.preventDefault()
      ход[дело]()
    }
    btn.onclick = (e) => {
      if (!e.detail) ход[дело]()
    }
  }
  холст.onpointerdown = (e) => {
    if (!меню.hidden || !e.isPrimary) return
    холст.setPointerCapture(e.pointerId)
    касание = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  холст.onpointermove = (e) => {
    if (касание?.id !== e.pointerId) return
    const dx = e.clientX - касание.x,
      dy = e.clientY - касание.y
    if (Math.hypot(dx, dy) < 20) return
    касание = null
    двойной = -1000
    if (Math.abs(dx) > Math.abs(dy)) ход[dx < 0 ? 'влево' : 'вправо']()
    else ход[dy < 0 ? 'прыжок' : 'подкат']()
  }
  холст.onpointerup = (e) => {
    холст.onpointermove(e)
    if (касание?.id !== e.pointerId) return
    касание = null
    if (e.timeStamp - двойной < 310) ход.щит()
    двойной = e.timeStamp
  }
  холст.onpointercancel = () => {
    касание = null
  }
  холст.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    стоп()
  })
  пауза.onclick = стоп
  бонус.onclick = () => {
    if (забег.заряд < 25 && !забег.щит) известие('Нужно 25 монет')
    else ход.щит()
  }
  function скрыто() {
    if (document.hidden) стоп()
  }
  document.addEventListener('visibilitychange', скрыто)
  addEventListener('keydown', клавиша, true)
  addEventListener('resize', размер)
  размер()
  выбор()
  прошлый = performance.now()
  кадр = requestAnimationFrame(цикл)
  return {
    старт,
    закрыт: закрыть,
    get забег() {
      return забег
    },
  }
}
