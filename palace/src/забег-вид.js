import { создатЗабег, ДОРОЖКА, ДЛИНА, ФИНИШ } from './забег.js'
import { оснастит } from './ведущий.js'

const ОФОРМЛЕНИЕ = `
#забег{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;overflow:hidden;background:#bfe3ff;color:#fff8e6;position:fixed;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;font:600 15px/1.25 system-ui,sans-serif}
#забег::backdrop{background:#0b1f1d}
#забег *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#забег [hidden]{display:none!important}
#забег canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#забег button{font:inherit;font-weight:800;cursor:pointer;color:#fff8e6;background:#103d32e6;border:1px solid #d4b170;border-radius:16px;padding:11px 16px;min-height:44px;touch-action:none}
#забег button:active{transform:scale(.96);background:#e9c46a;color:#10251f}
#забег .верх{position:absolute;left:12px;right:12px;top:10px;display:flex;gap:10px;align-items:center}
#забег .путь{position:relative;flex:1;height:14px;border-radius:999px;background:#103d32cc;border:1px solid #d4b170}
#забег .путь i{position:absolute;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #fff}
#забег .путь .я{background:#35c98a}
#забег .путь .он{background:#d2503a}
#забег .путь::after{content:'🏁';position:absolute;right:-4px;top:-9px;font-size:18px}
#забег .счет{background:#103d32e6;border:1px solid #d4b170;border-radius:999px;padding:7px 13px;white-space:nowrap}
#забег .счет.близко{background:#b3261e;border-color:#ffb4a8}
#забег .удар{animation:забегУдар .45s}
@keyframes забегУдар{0%{box-shadow:inset 0 0 0 100vmax #d2503a66}100%{box-shadow:inset 0 0 0 100vmax #d2503a00}}
#забег .ручки{position:absolute;left:14px;right:14px;bottom:16px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none}
#забег .ручки div{display:flex;gap:10px;pointer-events:auto}
#забег .ручки button{min-width:66px;min-height:60px;font-size:22px;border-radius:20px}
#забег .окно{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,430px);max-height:92dvh;overflow:auto;display:grid;gap:10px;padding:20px;border-radius:24px;background:linear-gradient(150deg,#163d38f2,#0a201ff2);border:1px solid #d4b170;text-align:center}
#забег .окно h2{margin:0;font:800 26px Georgia,serif;color:#ffe39c}
#забег .окно p{margin:0;color:#e6efe9;font-weight:500}
#забег .окно .главная{background:linear-gradient(135deg,#f6d77a,#e0a93a);color:#10251f;border:0;font-size:17px}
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
    верх = узел('div', 'верх', '', окно),
    путь = узел('div', 'путь', '', верх),
    меткаЕго = узел('i', 'он', '', путь),
    меткаМоя = узел('i', 'я', '', путь),
    отрыв = узел('div', 'счет', '', верх),
    монеты = узел('div', 'счет', '◉ 0', верх),
    стоп = узел('button', '', 'Выйти', верх),
    ручки = узел('div', 'ручки', '', окно),
    левые = узел('div', '', '', ручки),
    правые = узел('div', '', '', ручки),
    меню = узел('div', 'окно', '', окно)
  document.body.append(окно)
  document.body.classList.add('вЗабеге')
  окно.showModal()
  окно.addEventListener('cancel', (с) => с.preventDefault())

  let рисовалщик
  try {
    рисовалщик = new T.WebGLRenderer({
      canvas: холст,
      antialias: !слабое,
      powerPreference: 'high-performance',
    })
  } catch {
    окно.remove()
    выход?.('нет графики')
    return null
  }
  const мир = new T.Scene()
  мир.background = new T.Color(0xbfe3ff)
  мир.fog = new T.Fog(0xcfe9ff, 55, слабое ? 130 : 175)
  const небо = new T.HemisphereLight(0xffffff, 0xcdb894, 2.1),
    солнце = new T.DirectionalLight(0xfff2d6, 2.3)
  солнце.position.set(-6, 14, 8)
  мир.add(небо, солнце)
  const камера = new T.PerspectiveCamera(62, 1, 0.3, 260)

  const плитка = document.createElement('canvas')
  плитка.width = 96
  плитка.height = 64
  const перо = плитка.getContext('2d')
  for (let и = 0; и < 6; и++) {
    перо.fillStyle = ((и % 3) + Math.floor(и / 3)) % 2 ? '#1c5a49' : '#f3e6c4'
    перо.fillRect((и % 3) * 32, Math.floor(и / 3) * 32, 32, 32)
  }
  const узор = new T.CanvasTexture(плитка)
  узор.colorSpace = T.SRGBColorSpace
  узор.wrapS = узор.wrapT = T.RepeatWrapping
  узор.magFilter = T.NearestFilter
  узор.anisotropy = 4
  const ДАЛЬ = 250
  узор.repeat.set(1, ДАЛЬ / (ДОРОЖКА * 2))
  const дорога = new T.Mesh(
    new T.PlaneGeometry(ДОРОЖКА * 3, ДАЛЬ),
    new T.MeshStandardMaterial({ map: узор, roughness: 0.55, metalness: 0.05 }),
  )
  дорога.rotation.x = -Math.PI / 2
  дорога.position.set(0, 0, -ДАЛЬ / 2 + 14)
  const поле = new T.Mesh(
    new T.PlaneGeometry(260, ДАЛЬ + 60),
    new T.MeshStandardMaterial({ color: 0x2f7a5c, roughness: 0.9 }),
  )
  поле.rotation.x = -Math.PI / 2
  поле.position.set(0, -0.06, -ДАЛЬ / 2 + 14)
  мир.add(поле, дорога)
  const золото = new T.MeshStandardMaterial({ color: 0xe0a93a, roughness: 0.3, metalness: 0.75 }),
    белый = new T.MeshStandardMaterial({ color: 0xfff4d6, roughness: 0.4, metalness: 0.1 }),
    черный = new T.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.35, metalness: 0.2 }),
    красный = new T.MeshStandardMaterial({ color: 0xa8323a, roughness: 0.5 })
  for (const с of [-1, 1]) {
    const борт = new T.Mesh(new T.BoxGeometry(0.22, 0.28, ДАЛЬ), золото)
    борт.position.set(с * (ДОРОЖКА * 1.5 + 0.11), 0.14, -ДАЛЬ / 2 + 14)
    мир.add(борт)
  }
  const тело = (точки, сегм = 14) =>
    new T.LatheGeometry(
      точки.map(([р, в]) => new T.Vector2(р, в)),
      сегм,
    )
  const пешка = тело(
    [
      [0, 0],
      [0.42, 0],
      [0.44, 0.12],
      [0.2, 0.24],
      [0.15, 0.52],
      [0.27, 0.6],
      [0.22, 0.72],
      [0.3, 0.9],
      [0.2, 1.06],
      [0, 1.1],
    ],
    12,
  )
  const ладья = тело(
    [
      [0, 0],
      [1.0, 0],
      [1.02, 0.25],
      [0.78, 0.4],
      [0.72, 2.0],
      [0.95, 2.15],
      [0.95, 2.6],
      [0.7, 2.6],
      [0.7, 2.4],
      [0, 2.4],
    ],
    16,
  )
  const колонна = тело(
    [
      [0, 0],
      [1.3, 0],
      [1.35, 0.4],
      [0.7, 0.8],
      [0.5, 2.6],
      [0.85, 2.9],
      [0.7, 3.3],
      [1.0, 3.9],
      [0.6, 4.5],
      [0, 4.6],
    ],
    14,
  )
  function слитно(части) {
    const точки = [],
      нормали = []
    for (const [геометрия, x, y, z] of части) {
      const г = геометрия.index ? геометрия.toNonIndexed() : геометрия
      г.translate(x, y, z)
      точки.push(...г.attributes.position.array)
      нормали.push(...г.attributes.normal.array)
    }
    const итог = new T.BufferGeometry()
    итог.setAttribute('position', new T.Float32BufferAttribute(точки, 3))
    итог.setAttribute('normal', new T.Float32BufferAttribute(нормали, 3))
    return итог
  }
  const арка = слитно([
    [new T.CylinderGeometry(0.13, 0.16, 1.5, 10), -0.98, 0.75, 0],
    [new T.CylinderGeometry(0.13, 0.16, 1.5, 10), 0.98, 0.75, 0],
    [new T.BoxGeometry(2.3, 0.34, 0.4), 0, 1.6, 0],
    [new T.ConeGeometry(0.3, 0.6, 10), 0, 2.07, 0],
    [new T.SphereGeometry(0.13, 8, 6), 0, 2.42, 0],
  ])
  const набор = (геометрия, вещество, число) => {
    const о = new T.InstancedMesh(геометрия, вещество, число)
    о.frustumCulled = false
    о.count = 0
    мир.add(о)
    return о
  }
  const пешки = набор(пешка, белый, 60),
    ладьи = набор(ладья, черный, 30),
    арки = набор(арка, золото, 30),
    монетки = набор(new T.CylinderGeometry(0.32, 0.32, 0.07, 14).rotateX(Math.PI / 2), золото, 90),
    колонны = [набор(колонна, белый, 12), набор(колонна, черный, 12)],
    флажки = набор(new T.BoxGeometry(0.08, 2.4, 0.08).translate(0, 1.2, 0), красный, 40)
  const ворота = new T.Group()
  for (const с of [-1, 1]) {
    const башня = new T.Mesh(ладья, белый)
    башня.scale.set(1, 2.1, 1)
    башня.position.set(с * (ДОРОЖКА * 1.5 + 1.2), 0, 0)
    ворота.add(башня)
  }
  const лента = new T.Mesh(new T.BoxGeometry(ДОРОЖКА * 3 + 2.4, 0.9, 0.3), красный)
  лента.position.y = 5.2
  const корона = new T.Mesh(new T.ConeGeometry(0.9, 1.3, 8), золото)
  корона.position.y = 6.3
  ворота.add(лента, корона)
  мир.add(ворота)

  function бегун(номер) {
    const снасть = оснастит(T, облик(номер)),
      держатель = new T.Group()
    держатель.rotation.order = 'YXZ'
    держатель.rotation.y = Math.PI
    держатель.rotation.x = -Math.PI / 2
    держатель.scale.setScalar(0.36)
    держатель.add(снасть.тело)
    const опора = new T.Group(),
      тень = new T.Mesh(
        new T.CircleGeometry(0.62, 18),
        new T.MeshBasicMaterial({
          color: 0x0b1f1d,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      )
    тень.rotation.x = -Math.PI / 2
    тень.position.y = 0.02
    мир.add(тень)
    опора.add(держатель)
    мир.add(опора)
    return { снасть, опора, тень }
  }
  const я = бегун(свой),
    он = бегун(чужой)
  function позаБега(кто, время, темп, высота, подкат, сбой) {
    const мах = Math.sin(время * темп),
      с = кто.снасть
    с.ноги.forEach(
      (нога, и) => (нога.rotation.x = высота > 0.05 ? -0.55 : (и ? 1 : -1) * мах * 0.95),
    )
    с.руки.forEach((рука, и) => {
      рука.узел.rotation.x = (и ? -1 : 1) * мах * 0.85
      рука.узел.rotation.y = 0
    })
    с.тело.rotation.x += ((подкат > 0 ? -1.25 : 0.12) - с.тело.rotation.x) * 0.35
    с.тело.position.z = подкат > 0 ? 0.9 : Math.abs(мах) * 0.12
    кто.опора.visible = !(сбой > 0 && Math.floor(время * 14) % 2)
  }

  let забег = null,
    роль = 'бегу',
    кадр = 0,
    прошлый = 0,
    закрыт = false,
    счетСобытий = 0,
    итогПоказан = false
  const м = new T.Matrix4(),
    поворот = new T.Matrix4()
  function размер() {
    const ш = окно.clientWidth || innerWidth,
      в = окно.clientHeight || innerHeight
    рисовалщик.setPixelRatio(Math.min(слабое ? 1.25 : 2, devicePixelRatio || 1))
    рисовалщик.setSize(ш, в, false)
    камера.aspect = ш / в
    камера.fov = камера.aspect < 1 ? 78 : 62
    камера.updateProjectionMatrix()
  }
  function рисоват(сейчас) {
    const с = забег,
      время = сейчас / 1000,
      поз = с ? с.поз : (время * 6) % 400
    узор.offset.y = поз / (ДОРОЖКА * 2)
    let п = 0,
      л = 0,
      а = 0,
      мн = 0
    if (с) {
      for (const ряд of с.трасса.ряды) {
        const z = -(ряд.z - поз)
        if (z > 12) continue
        if (z < -170) break
        ряд.виды.forEach((вид, полоса) => {
          const x = (полоса - 1) * ДОРОЖКА
          if (вид === 'пешки') {
            пешки.setMatrixAt(п++, м.makeTranslation(x - 0.55, 0, z))
            пешки.setMatrixAt(п++, м.makeTranslation(x + 0.55, 0, z))
          } else if (вид === 'ладья') ладьи.setMatrixAt(л++, м.makeTranslation(x, 0, z))
          else if (вид === 'арка') арки.setMatrixAt(а++, м.makeTranslation(x, 0, z))
        })
      }
      поворот.makeRotationY(время * 3)
      for (let и = Math.max(0, с.монета - 3); и < с.трасса.монеты.length && мн < 90; и++) {
        const монета = с.трасса.монеты[и],
          z = -(монета.z - поз)
        if (z < -120) break
        if (с.взятые.has(и) || z > 8) continue
        монетки.setMatrixAt(мн++, м.copy(поворот).setPosition(монета.x, монета.y, z))
      }
    }
    пешки.count = п
    ладьи.count = л
    арки.count = а
    монетки.count = мн
    for (const о of [пешки, ладьи, арки, монетки]) о.instanceMatrix.needsUpdate = true
    const шаг = 22
    for (let цвет = 0; цвет < 2; цвет++) {
      let к = 0
      for (let и = 0; и < 6; и++)
        for (const сторона of [-1, 1]) {
          const z = -(и * шаг * 2 + цвет * шаг - (поз % (шаг * 2))) + 10
          колонны[цвет].setMatrixAt(
            к++,
            м.makeTranslation(
              сторона * (ДОРОЖКА * 1.5 + 4.2 + (сторона > 0 ? цвет : 1 - цвет) * 3),
              0,
              z,
            ),
          )
        }
      колонны[цвет].count = к
      колонны[цвет].instanceMatrix.needsUpdate = true
    }
    const доФиниша = ДЛИНА - поз
    ворота.visible = !!с && доФиниша < 190
    ворота.position.z = -доФиниша
    let ф = 0
    if (с)
      for (let и = 0; и < 20; и++) {
        const z = -(ДЛИНА - ФИНИШ + и * 7.5 - поз)
        if (z > 10 || z < -170) continue
        for (const сторона of [-1, 1])
          флажки.setMatrixAt(ф++, м.makeTranslation(сторона * (ДОРОЖКА * 1.5 + 0.5), 0, z))
      }
    флажки.count = ф
    флажки.instanceMatrix.needsUpdate = true
    const темп = с ? 9 + с.скорост * 0.45 : 9,
      x = с ? с.x : 0
    я.опора.position.set(x, с ? с.y : 0, 0)
    позаБега(я, время, темп, с ? с.y : 0, с ? с.подкат : 0, с ? с.защита : 0)
    const дальше = с ? с.отрыв : 9
    он.опора.position.set(с ? с.соперник.x : 0, 0, роль === 'бегу' ? дальше : -дальше)
    позаБега(он, время + 0.4, темп, 0, 0, с && роль !== 'бегу' ? с.соперник.сбой : 0)
    он.опора.visible = он.опора.visible && (роль !== 'бегу' || дальше < 7.2)
    for (const кто of [я, он]) {
      кто.тень.position.x = кто.опора.position.x
      кто.тень.position.z = кто.опора.position.z
      кто.тень.visible = кто.опора.visible
      кто.тень.scale.setScalar(1 - Math.min(0.5, кто.опора.position.y * 0.3))
    }
    камера.position.set(x * 0.6, 3.5, 6.6)
    камера.lookAt(x * 0.4, 1.25, -9)
    рисовалщик.render(мир, камера)
  }
  function приборы() {
    const с = забег
    if (!с) return
    const моя = Math.min(1, с.поз / ДЛИНА),
      его = Math.min(1, Math.max(0, (с.поз + (роль === 'бегу' ? -с.отрыв : с.отрыв)) / ДЛИНА))
    меткаМоя.style.left = моя * 100 + '%'
    меткаЕго.style.left = его * 100 + '%'
    отрыв.textContent =
      (роль === 'бегу' ? 'Отрыв · ' : 'До цели · ') + Math.max(0, с.отрыв).toFixed(0) + ' м'
    отрыв.classList.toggle('близко', роль === 'бегу' ? с.отрыв < 4 : с.отрыв > 16)
    монеты.textContent = '◉ ' + с.монет
    while (счетСобытий < с.события.length)
      if (с.события[счетСобытий++].вид === 'удар') {
        окно.classList.remove('удар')
        void окно.offsetWidth
        окно.classList.add('удар')
        navigator.vibrate?.(60)
      }
  }
  function цикл(сейчас) {
    if (закрыт) return
    кадр = requestAnimationFrame(цикл)
    const прошло = Math.min(0.1, (сейчас - прошлый) / 1000)
    прошлый = сейчас
    if (забег && !document.hidden) {
      if (!забег.итог) {
        забег.шаг(прошло)
        приборы()
      }
      if (забег.итог && !итогПоказан) конец()
    }
    рисоват(сейчас)
  }
  function старт(новая) {
    роль = новая
    забег = создатЗабег({ зерно: (Math.random() * 1e9) | 0, роль })
    счетСобытий = 0
    итогПоказан = false
    меню.hidden = true
    ручки.hidden = верх.hidden = false
    приборы()
  }
  function показатМеню(заголовок, текст) {
    меню.replaceChildren()
    меню.hidden = false
    ручки.hidden = true
    узел('h2', '', заголовок, меню)
    узел('p', '', текст, меню)
    узел('button', 'главная', 'Убегать · добежать до финиша', меню).onclick = () => старт('бегу')
    узел('button', 'главная', 'Догонять · поймать до финиша', меню).onclick = () => старт('догоняю')
    узел(
      'p',
      '',
      'Влево и вправо — сменить дорожку. Вверх — прыжок через пешек. Вниз — подкат под арку. Ладью можно только обойти.',
      меню,
    )
    узел('button', '', 'Выйти во дворец', меню).onclick = закрыт_
  }
  function конец() {
    итогПоказан = true
    const с = забег,
      победа = с.итог === 'победа'
    показатМеню(
      победа ? 'Победа!' : роль === 'бегу' ? 'Тебя поймали' : 'Соперник убежал',
      (роль === 'бегу'
        ? победа
          ? 'Ты добежал до финиша, ' + соперник + ' не догнал.'
          : соперник + ' догнал тебя на ' + Math.round(с.поз) + ' м из ' + ДЛИНА + '.'
        : победа
          ? 'Ты поймал соперника по имени ' + соперник + ' за ' + Math.round(с.время) + ' с.'
          : соперник + ' добежал до финиша раньше.') +
        '   Монеты · ' +
        с.монет +
        '   ·   Ошибок · ' +
        с.удары,
    )
  }
  function закрыт_() {
    if (закрыт) return
    закрыт = true
    cancelAnimationFrame(кадр)
    removeEventListener('keydown', клавиша)
    removeEventListener('resize', размер)
    рисовалщик.dispose()
    рисовалщик.forceContextLoss?.()
    окно.close()
    окно.remove()
    document.body.classList.remove('вЗабеге')
    выход?.()
  }
  const ход = {
    влево: () => забег?.влево(),
    вправо: () => забег?.вправо(),
    прыжок: () => забег?.прыжок(),
    подкат: () => забег?.скольжение(),
  }
  function клавиша(с) {
    const дело = {
      ArrowLeft: 'влево',
      KeyA: 'влево',
      ArrowRight: 'вправо',
      KeyD: 'вправо',
      ArrowUp: 'прыжок',
      KeyW: 'прыжок',
      Space: 'прыжок',
      ArrowDown: 'подкат',
      KeyS: 'подкат',
    }[с.code]
    if (с.code === 'Escape') return закрыт_()
    if (!дело || !забег || забег.итог) return
    с.preventDefault()
    ход[дело]()
  }
  for (const [знак, дело, куда] of [
    ['←', 'влево', левые],
    ['→', 'вправо', левые],
    ['↓', 'подкат', правые],
    ['↑', 'прыжок', правые],
  ]) {
    const кнопка = узел('button', '', знак, куда)
    кнопка.setAttribute('aria-label', дело)
    кнопка.addEventListener('pointerdown', (с) => {
      с.preventDefault()
      с.stopPropagation()
      ход[дело]()
    })
  }
  let касание = null
  холст.addEventListener('pointerdown', (с) => (касание = [с.clientX, с.clientY]))
  холст.addEventListener('pointerup', (с) => {
    if (!касание) return
    const dx = с.clientX - касание[0],
      dy = с.clientY - касание[1]
    касание = null
    if (Math.hypot(dx, dy) < 22) return
    if (Math.abs(dx) > Math.abs(dy)) ход[dx < 0 ? 'влево' : 'вправо']()
    else ход[dy < 0 ? 'прыжок' : 'подкат']()
  })
  стоп.onclick = закрыт_
  addEventListener('keydown', клавиша)
  addEventListener('resize', размер)
  размер()
  верх.hidden = true
  показатМеню(
    'Шахматный забег',
    'Длинная дорога из клеток, ' + ДЛИНА + ' метров до короны. Соперник · ' + соперник + '.',
  )
  прошлый = performance.now()
  кадр = requestAnimationFrame(цикл)
  return {
    старт,
    закрыт: закрыт_,
    get забег() {
      return забег
    },
  }
}
