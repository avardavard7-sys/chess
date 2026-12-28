export function оснастит(T, тело) {
  тело.position.set(0, 0, 0)
  тело.rotation.set(0, 0, 0)
  тело.scale.setScalar(1)
  тело.visible = true
  for (const част of тело.children) if (част.isGroup) част.rotation.set(0, 0, 0)
  тело.updateMatrixWorld(true)
  const короб = new T.Box3(),
    центр = new T.Vector3(),
    руки = [],
    ноги = [],
    головные = []
  for (const част of [...тело.children]) {
    короб.setFromObject(част)
    if (част.isGroup) {
      if (част.position.z > 2.6) {
        короб.getCenter(центр)
        const сторона = центр.x < 0 ? -1 : 1,
          плечо = сторона * (Math.min(Math.abs(короб.min.x), Math.abs(короб.max.x)) + 0.24)
        част.position.x = плечо
        for (const кусок of част.children) кусок.position.x -= плечо
        руки.push({ узел: част, сторона })
      } else ноги.push(част)
    } else if (короб.max.z > 3.9) головные.push(част)
  }
  const голова = new T.Group()
  голова.position.set(0, 0, 3.6)
  тело.add(голова)
  for (const част of головные) {
    тело.remove(част)
    част.position.z -= 3.6
    голова.add(част)
  }
  const рот = new T.Mesh(
    new T.CircleGeometry(0.105, 14),
    new T.MeshBasicMaterial({ color: 0x4d1218 }),
  )
  рот.rotation.x = Math.PI / 2
  рот.position.set(0, -0.556, 0.235)
  рот.visible = false
  голова.add(рот)
  руки.sort((а, б) => а.сторона - б.сторона)
  return { тело, руки, ноги, голова, рот }
}

export function поза(снасть, вид, фаза, время, говорит) {
  const волна = Math.sin(время * 1.7)
  const итог = {
    левая: [0.05 * волна, 0],
    правая: [-0.05 * волна, 0],
    кивок: 0,
    качание: 0,
    наклон: 0,
    прыжок: 0,
    рот: 0,
    поворот: 0.26,
  }
  if (говорит) {
    итог.кивок = 0.05 * Math.sin(время * 6.1)
    итог.рот = 0.3 + 0.7 * Math.abs(Math.sin(время * 13.5))
    итог.правая = [-0.78 + 0.24 * Math.sin(время * 4.3), 0.32 + 0.1 * Math.sin(время * 3.1)]
  }
  if (вид === 'привет') {
    итог.левая = [0, 2.5 + 0.4 * Math.sin(время * 10.5)]
    итог.наклон = 0.07
    итог.поворот = 0.1
  } else if (вид === 'да') {
    итог.кивок = 0.24 * Math.sin(фаза * Math.PI * 4)
    итог.прыжок = 0.2 * Math.abs(Math.sin(фаза * Math.PI * 2))
  } else if (вид === 'нет') {
    итог.качание = 0.32 * Math.sin(фаза * Math.PI * 5)
    итог.правая = [-0.5, 0.2]
  } else if (вид === 'думает') {
    итог.наклон = 0.13
    итог.правая = [-2.05, 0.08]
    итог.кивок = 0.06
  } else if (вид === 'радост') {
    итог.левая = [0, 2.7 + 0.25 * Math.sin(время * 12)]
    итог.правая = [0, 2.7 + 0.25 * Math.sin(время * 12 + 1)]
    итог.прыжок = 0.3 * Math.abs(Math.sin(фаза * Math.PI * 3))
    итог.поворот = 0
  }
  return итог
}

export function применит(снасть, цель, вес) {
  const [левая, правая] = снасть.руки
  const к = (узел, поле, значение) =>
    (узел.rotation[поле] += (значение - узел.rotation[поле]) * вес)
  if (левая) {
    к(левая.узел, 'x', цель.левая[0])
    к(левая.узел, 'y', цель.левая[1])
  }
  if (правая) {
    к(правая.узел, 'x', цель.правая[0])
    к(правая.узел, 'y', -цель.правая[1])
  }
  к(снасть.голова, 'x', цель.кивок)
  к(снасть.голова, 'z', цель.качание)
  к(снасть.голова, 'y', цель.наклон)
  снасть.рот.visible = цель.рот > 0.08
  снасть.рот.scale.set(1.15, 0.25 + 0.75 * цель.рот, 1)
}

const ДЛИНЫ = { привет: 2.6, да: 0.9, нет: 1.05, думает: 1.7, радост: 1.6 }

export function создатВедущего({ T, панел, облик, портреты, слабое, плоский }) {
  const блок = (класс, тег = 'div') => {
    const э = document.createElement(тег)
    э.className = класс
    return э
  }
  const корен = блок('ведущий'),
    речи = блок('ведущийРечи'),
    сцена = блок('ведущийСцена'),
    холст = блок('ведущийХолст', 'canvas'),
    лицо = блок('ведущийЛицо', 'img'),
    подпис = блок('ведущийИмя')
  корен.hidden = true
  речи.setAttribute('aria-live', 'polite')
  лицо.alt = ''
  сцена.append(холст, лицо, подпис)
  корен.append(речи, сцена)
  панел.prepend(корен)

  let рисовалщик = null,
    мир = null,
    камера = null,
    кто = null,
    снасть = null,
    идет = false,
    прошлый = 0,
    жест = null,
    говоритДо = 0,
    печат = null,
    бывал = new Set()
  const снасти = new Map()
  const шаг = слабое ? 48 : 30

  function запуск() {
    if (плоский || рисовалщик) return
    try {
      рисовалщик = new T.WebGLRenderer({
        canvas: холст,
        alpha: true,
        antialias: !слабое,
        powerPreference: 'low-power',
      })
      рисовалщик.setClearColor(0x000000, 0)
      мир = new T.Scene()
      const небо = new T.HemisphereLight(0xfff6e6, 0xcfae90, 2.2),
        солнце = new T.DirectionalLight(0xfff1d8, 2.4)
      небо.position.set(0, 0, 10)
      солнце.position.set(-4, -9, 9)
      мир.add(небо, солнце)
      камера = new T.PerspectiveCamera(30, 1, 0.5, 60)
      камера.up.set(0, 0, 1)
      холст.addEventListener('webglcontextlost', (с) => {
        с.preventDefault()
        плоский = true
        корен.classList.add('плоский')
      })
    } catch {
      плоский = true
      рисовалщик = null
    }
    корен.classList.toggle('плоский', плоский)
  }

  function размер() {
    if (!рисовалщик || плоский) return false
    const ш = холст.clientWidth,
      в = холст.clientHeight
    if (ш < 40 || в < 40) return false
    const плотност = Math.min(слабое ? 1.25 : 2, devicePixelRatio || 1)
    if (холст.width !== Math.round(ш * плотност) || холст.height !== Math.round(в * плотност)) {
      рисовалщик.setPixelRatio(плотност)
      рисовалщик.setSize(ш, в, false)
      камера.aspect = ш / в
      const охват = Math.max(5.7, 5.1 / камера.aspect),
        даль = охват / (2 * Math.tan((камера.fov * Math.PI) / 360))
      камера.position.set(0.2, -даль, 3.25)
      камера.lookAt(0.1, 0, 2.72)
      камера.updateProjectionMatrix()
    }
    return true
  }

  function кадр(сейчас) {
    if (!идет) return
    if (!панел.open || корен.hidden) {
      идет = false
      return
    }
    requestAnimationFrame(кадр)
    if (сейчас - прошлый < шаг) return
    const прошло = Math.min(0.1, (сейчас - прошлый) / 1000)
    прошлый = сейчас
    const время = сейчас / 1000
    if (жест && время > жест.конец) жест = null
    const говорит = время < говоритДо
    корен.classList.toggle('говорит', говорит)
    корен.dataset.жест = жест?.вид || ''
    if (!снасть || !размер()) return
    const фаза = жест ? (время - жест.начало) / (жест.конец - жест.начало) : 0
    const цель = поза(снасть, жест?.вид, фаза, время, говорит)
    применит(снасть, цель, 1 - Math.exp(-13 * прошло))
    снасть.тело.position.z = цель.прыжок + 0.02 * Math.sin(время * 1.7)
    снасть.тело.rotation.z += (цель.поворот - снасть.тело.rotation.z) * (1 - Math.exp(-6 * прошло))
    рисовалщик.render(мир, камера)
  }

  function пуск() {
    if (идет) return
    идет = true
    прошлый = performance.now() - шаг
    requestAnimationFrame(кадр)
  }

  function показат(новый, настройки = {}) {
    if (!новый) return скрыт()
    запуск()
    const сменился = !кто || кто.имя !== новый.имя || кто.облик !== новый.облик
    кто = новый
    корен.hidden = false
    панел.classList.add('сВедущим')
    подпис.textContent = новый.имя + (новый.дело ? ' · ' + новый.дело : '')
    лицо.src = портреты[новый.облик] || портреты[0]
    if (сменился) {
      речи.replaceChildren()
      if (мир && !плоский) {
        if (снасть) мир.remove(снасть.тело)
        if (!снасти.has(новый.облик)) снасти.set(новый.облик, оснастит(T, облик(новый.облик)))
        снасть = снасти.get(новый.облик)
        мир.add(снасть.тело)
      }
    }
    пуск()
    if (настройки.привет) {
      const ключ = настройки.ключ || новый.имя
      сказат(
        бывал.has(ключ) && настройки.снова ? настройки.снова : настройки.привет,
        'info',
        'привет',
      )
      бывал.add(ключ)
    }
    return сменился
  }

  function сделат(вид) {
    if (!ДЛИНЫ[вид]) return
    const начало = performance.now() / 1000
    жест = { вид, начало, конец: начало + ДЛИНЫ[вид] }
  }

  function сказат(текст, вид = 'info', движение = '') {
    if (!кто || корен.hidden || !текст) return
    const прежняя = речи.lastElementChild
    if (прежняя && прежняя.dataset.текст === текст) return
    if (печат) {
      clearInterval(печат.счетчик)
      печат.узел.textContent = печат.текст
      печат = null
    }
    const узел = блок('реплика ' + (вид || 'info'))
    узел.dataset.текст = текст
    речи.append(узел)
    while (речи.children.length > 4) речи.firstElementChild.remove()
    const длина = Math.min(6.5, Math.max(1.3, текст.length / 34))
    говоритДо = performance.now() / 1000 + длина
    if (движение) сделат(движение)
    let показано = 0
    const порция = Math.max(1, Math.ceil(текст.length / (длина * 22)))
    const запис = {
      узел,
      текст,
      счетчик: setInterval(() => {
        показано = Math.min(текст.length, показано + порция)
        узел.textContent = текст.slice(0, показано)
        речи.scrollTop = речи.scrollHeight
        if (показано >= текст.length) {
          clearInterval(запис.счетчик)
          if (печат === запис) печат = null
        }
      }, 45),
    }
    печат = запис
    пуск()
  }

  function скрыт() {
    корен.hidden = true
    панел.classList.remove('сВедущим')
    идет = false
    говоритДо = 0
    if (печат) {
      clearInterval(печат.счетчик)
      печат = null
    }
  }

  addEventListener('resize', () => {
    if (!корен.hidden) пуск()
  })

  return {
    показат,
    сказат,
    сделат,
    скрыт,
    get кто() {
      return корен.hidden ? null : кто
    },
    get реплики() {
      return [...речи.children].map((р) => р.dataset.текст)
    },
    get режим() {
      return плоский ? 'плоский' : 'объем'
    },
  }
}
