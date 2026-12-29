import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ЛЮДЕЙ = Number(process.env.HK_TEST_CAPACITY || 48)
const папка = mkdtempSync(join(tmpdir(), 'зал-'))
const сервер = fileURLToPath(new URL('./server.js', import.meta.url))
writeFileSync(
  join(папка, 'база.js'),
  `import { step } from ${JSON.stringify(сервер)}
const мир = (globalThis.мир = { зал: { room: {}, rev: 0 }, темы: new Map(), счет: {}, вызовы: 0, каналы: new Map() })
function разослат(тема, событие, данные, кроме) {
  for (const канал of мир.темы.get(тема) || [])
    if (канал !== кроме)
      for (const [тип, имя, обработчик] of канал.обработчики)
        if (тип === 'broadcast' && имя === событие)
          setTimeout(() => канал.state === 'joined' && обработчик({ payload: structuredClone(данные) }), 25 + Math.random() * 70)
}
const пусто = () => {
  const цепочка = new Proxy(function () {}, {
    get: (_, ключ) => (ключ === 'then' ? (готово) => готово({ data: [], error: null }) : () => цепочка),
  })
  return цепочка
}
export function createBrowserClient() {
  const uid = globalThis.текущий
  const session = { user: { id: uid }, access_token: 'т' }
  const мои = new Set()
  мир.каналы.set(uid, мои)
  return {
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange() {},
      signOut: async () => {},
    },
    realtime: { setAuth: async () => {} },
    from: пусто,
    channel(тема) {
      const канал = {
        тема,
        state: 'closed',
        обработчики: [],
        on(тип, фильтр, обработчик) {
          this.обработчики.push([тип, фильтр.event, обработчик])
          return this
        },
        subscribe(готово) {
          this.state = 'joined'
          if (!мир.темы.has(тема)) мир.темы.set(тема, new Set())
          мир.темы.get(тема).add(this)
          мои.add(this)
          setTimeout(() => готово?.('SUBSCRIBED'), 5)
          return this
        },
        send({ event, payload }) {
          мир.счет[event] = (мир.счет[event] || 0) + 1
          разослат(тема, event, payload, this)
          return Promise.resolve('ok')
        },
      }
      return канал
    },
    removeChannel: async (канал) => {
      канал.state = 'closed'
      мир.темы.get(канал.тема)?.delete(канал)
      мои.delete(канал)
    },
    functions: {
      invoke: async (имя, { body }) => {
        мир.вызовы++
        await new Promise((готово) => setTimeout(готово, 40 + Math.random() * 120))
        try {
          const итог = step(
            { room: structuredClone(мир.зал.room), name: 'Ученик ' + uid.slice(-2), elo: 1000, blocks: [] },
            uid,
            body,
            Date.now(),
            ${ЛЮДЕЙ},
          )
          if (итог.update) {
            мир.зал.room = итог.nextroom
            мир.зал.rev++
            if (итог.notify) разослат('hk:v1:updates', 'sync', { rev: мир.зал.rev })
          }
          return { data: { view: итог.view, rev: мир.зал.rev } }
        } catch (ошибка) {
          return { data: { error: ошибка.message } }
        }
      },
    },
  }
}
`,
)
const выход = join(папка, 'связь.mjs')
await build({
  entryPoints: [fileURLToPath(new URL('./link.js', import.meta.url))],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: выход,
  logLevel: 'silent',
  plugins: [
    {
      name: 'подмена',
      setup(сборка) {
        сборка.onResolve({ filter: /^@supabase\/ssr$/ }, () => ({ path: join(папка, 'база.js') }))
      },
    },
  ],
})
const слушатели = { addEventListener() {}, removeEventListener() {} }
Object.assign(globalThis, {
  location: { protocol: 'https:', search: '', hash: '', origin: 'https://x', pathname: '/palace' },
  window: { ...слушатели, opener: null },
  document: { ...слушатели, hidden: false },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  history: { replaceState() {} },
})
process.env.NEXT_PUBLIC_SUPABASE_URL ||= 'https://x.supabase.co'
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||= 'k'
const { connection } = await import(pathToFileURL(выход).href)
const мир = globalThis.мир
const начало = performance.now()
const место = (и, t) => {
  const угол = (и / ЛЮДЕЙ) * Math.PI * 2 + (t / 1000) * 0.35
  const радиус = 6 + (и % 6) * 2.4
  return { x: Math.sin(угол) * радиус, y: Math.cos(угол) * радиус, z: 0, face: угол, avatar: и % 6 }
}
const клиенты = []
for (let и = 0; и < ЛЮДЕЙ + 3; и++) {
  globalThis.текущий = 'uid-' + String(и).padStart(4, '0')
  const net = connection()
  net.pose = () => ({ pos: место(и, performance.now() - начало), air: null, car: null })
  клиенты.push({ и, uid: globalThis.текущий, net, вид: null, ошибка: '' })
}
await Promise.all(клиенты.map((к) => к.net.login()))
let идет = true
const круг = async (к) => {
  let первый = true
  while (идет) {
    try {
      к.вид = await к.net.call({ op: первый ? 'join' : undefined, pos: место(к.и, performance.now() - начало) })
      первый = false
    } catch (ошибка) {
      к.ошибка = ошибка.message
      if (/Зал заполнен/.test(ошибка.message)) return
    }
    await new Promise((готово) => setTimeout(готово, 240))
  }
}
for (const к of клиенты.slice(0, ЛЮДЕЙ)) {
  круг(к)
  await new Promise((готово) => setTimeout(готово, 25))
}
await new Promise((готово) => setTimeout(готово, 2500))
for (const к of клиенты.slice(ЛЮДЕЙ)) круг(к)
await new Promise((готово) => setTimeout(готово, 1500))
const счетДо = { ...мир.счет },
  вызовыДо = мир.вызовы,
  отметка = performance.now()
let худший = 0,
  замеров = 0,
  рывок = 0
const прошлые = new Map()
const замер = setInterval(() => {
  const сейчас = performance.now()
  for (const к of клиенты.slice(0, ЛЮДЕЙ)) {
    for (const сосед of клиенты.slice(0, ЛЮДЕЙ)) {
      if (сосед === к) continue
      const точка = к.net.движение(сосед.uid, сейчас)
      if (!точка) continue
      const верно = место(сосед.и, сейчас - начало)
      худший = Math.max(худший, Math.hypot(точка.x - верно.x, точка.y - верно.y))
      const ключ = к.uid + сосед.uid,
        было = прошлые.get(ключ)
      if (было) рывок = Math.max(рывок, Math.hypot(точка.x - было.x, точка.y - было.y) / ((сейчас - было.t) / 1000))
      прошлые.set(ключ, { x: точка.x, y: точка.y, t: сейчас })
      замеров++
    }
  }
}, 33)
await new Promise((готово) => setTimeout(готово, ЛЮДЕЙ > 48 ? 12000 : 6000))
clearInterval(замер)
идет = false
const секунд = (performance.now() - отметка) / 1000
const позиций = ((мир.счет.pos || 0) - (счетДо.pos || 0)) / секунд
const запросов = (мир.вызовы - вызовыДо) / секунд
const вошли = клиенты.slice(0, ЛЮДЕЙ)
assert.ok(вошли.every((к) => к.вид && !к.ошибка), 'не все вошли: ' + вошли.find((к) => к.ошибка)?.ошибка)
assert.ok(вошли.every((к) => к.вид.users.filter((п) => п.online).length === ЛЮДЕЙ))
assert.ok(клиенты.slice(ЛЮДЕЙ).every((к) => /Зал заполнен/.test(к.ошибка)))
const подписок = вошли.map((к) => [...мир.каналы.get(к.uid)].filter((канал) => канал.тема.startsWith('hk:v1:p:')).length)
assert.ok(Math.max(...подписок) <= 21, 'подписок ' + Math.max(...подписок))
assert.ok(Math.min(...подписок) >= 13)
assert.ok(позиций <= (ЛЮДЕЙ > 48 ? 100 : 82) && позиций > 40, 'позиций в секунду ' + позиций)
assert.ok(запросов < 30, 'запросов в секунду ' + запросов)
const скорост = 0.35 * (6 + 5 * 2.4)
assert.ok(замеров > 20000)
assert.ok(худший < скорост * (ЛЮДЕЙ > 48 ? 2 : 1.3) + 1, 'отставание ' + худший)
assert.ok(рывок < скорост * 3.2, 'рывок ' + рывок + ' при скорости ' + скорост)
console.log(
  'PASS ' + ЛЮДЕЙ + ' clients on the real link and server logic: ' +
    позиций.toFixed(0) +
    ' position msgs/s total, ' +
    запросов.toFixed(1) +
    ' server calls/s, ≤' +
    Math.max(...подписок) +
    ' channels each, worst lag ' +
    худший.toFixed(2) +
    ' m, 3 extra visitors get a clear "hall is full"',
)
process.exit(0)
