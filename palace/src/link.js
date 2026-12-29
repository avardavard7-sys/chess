import { пределЗала, координатыЗала } from './пространство.js'
import { schoolDirectory } from './school.js'
import { создатЛавку, рейтингШколы } from './лавка.js'
import { создатУспехи } from './успехи.js'
import { создатНаграды } from './награды.js'
import { списокТурниров, вступит, покинут } from './турниры.js'
import { googleReturn, selectGoogle, completeGoogle } from './google.js'
import { createBrowserClient } from '@supabase/ssr'
import { connection as offline } from './offline-link.js'
import { URL_SCHOOL, PUBLIC_KEY } from './config.js'
import { Сглаживание, шагОтправки, ближние } from './плавност.js'
const finite = (v, m) => Number.isFinite(v) && Math.abs(v) <= m
export function packet(d) {
  if (
    !d ||
    !finite(d.x, пределЗала) ||
    !finite(d.y, пределЗала) ||
    Math.hypot(d.x, d.y) > пределЗала ||
    !finite(d.z, 24) ||
    d.z < 0 ||
    !finite(d.face, 1e6) ||
    !Number.isInteger(d.avatar) ||
    d.avatar < 0 ||
    d.avatar > 5
  )
    return null
  const { x, y, z, face, avatar, air: a, car: m } = d
  const метка = finite(d.t, 1e13) ? d.t : null
  let air = null,
    car = null
  if (
    a &&
    finite(a.x, 30000) &&
    finite(a.y, 6600) &&
    a.y >= 0 &&
    finite(a.z, 30000) &&
    finite(a.yaw, 1e5) &&
    finite(a.bank, 1.31) &&
    finite(a.pitch, 1.21) &&
    finite(a.speed, 360)
  )
    air = {
      x: a.x,
      y: a.y,
      z: a.z,
      yaw: a.yaw,
      bank: a.bank,
      pitch: a.pitch,
      speed: a.speed,
      at: Date.now(),
    }
  if (
    m &&
    finite(m.d, 1e6) &&
    finite(m.u, 10000) &&
    finite(m.yaw, 1e5) &&
    finite(m.lift, 25) &&
    finite(m.v, 140)
  )
    car = { d: m.d, u: m.u, yaw: m.yaw, lift: m.lift, v: m.v, r: !!m.r }
  return {
    x,
    y,
    z,
    face,
    avatar: d.elf === true ? avatar + 6 : avatar,
    air,
    car,
    метка,
    стоит: d.s === 1,
  }
}
export function connection() {
  if (location.protocol === 'file:' || new URLSearchParams(location.search).has('solo'))
    return offline()
  const callback = googleReturn()
  const db = createBrowserClient(URL_SCHOOL, PUBLIC_KEY, { auth: { flowType: 'pkce' } })
  const api = {}
  api.лавка = создатЛавку(db, () => session?.user?.id || null)
  api.рейтингШколы = (сколко) => рейтингШколы(db, сколко)
  const ктоЯ = () => session?.user?.id || null
  api.успехи = создатУспехи(db, ктоЯ, (тема) =>
    fetch('/puzzles/' + тема + '.json')
      .then((ответ) => {
        if (!ответ.ok) throw Error('Нет списка задач')
        return ответ.json()
      })
      .then((список) => список.map((задача) => задача.id)),
  )
  api.награды = создатНаграды(db, ктоЯ, {
    взят() {
      try {
        return JSON.parse(localStorage.getItem('хкНаграды') || '[]')
      } catch {
        return []
      }
    },
    положит(список) {
      try {
        localStorage.setItem('хкНаграды', JSON.stringify(список))
      } catch {}
    },
  })
  api.турниры = {
    список: () => списокТурниров(db, ктоЯ()),
    вступит: (турнир) => вступит(db, ктоЯ(), турнир),
    покинут: (турнир) => покинут(db, ктоЯ(), турнир),
  }
  const pos = new Map(),
    subs = new Map(),
    гладкие = new Сглаживание(),
    слабое =
      (navigator.maxTouchPoints > 0 && (navigator.deviceMemory || 8) <= 4) ||
      (navigator.hardwareConcurrency || 8) <= 4
  let важныеКаналы = new Set(),
    срокЧтения = 0,
    прошлаяПоза = ''
  let session,
    view,
    lastRead = 0,
    responseAt = 0,
    rev = 0,
    desired = 0,
    updates,
    sendChannel,
    lastPacket = '',
    lastSent = 0,
    subscribed = false,
    backoff = 0
  const outgoing = () => subs.get(session?.user.id)
  function watch(uid) {
    const ch = db.channel('hk:v1:p:' + uid, {
      config: { private: true, broadcast: { self: false } },
    })
    subs.set(uid, ch)
    ch.on('broadcast', { event: 'play' }, ({ payload }) => {
      const sender = view?.users.find((p) => p.uid === uid)
      if (sender && subs.get(uid) === ch) api.receiveRound?.(sender.id, payload)
    })
      .on('broadcast', { event: 'voice' }, ({ payload }) => {
        if (subs.get(uid) === ch && uid !== session?.user.id) api.onVoice?.(uid, payload)
      })
      .on('broadcast', { event: 'pos' }, ({ payload }) => {
        const data = packet(payload)
        if (!data || subs.get(uid) !== ch) return
        const сейчас = performance.now()
        pos.set(uid, { data, at: сейчас })
        гладкие.принят(uid, data, сейчас, data.метка)
      })
      .subscribe((status) => {
        if (uid === session?.user.id && ch === outgoing()) {
          sendChannel = status === 'SUBSCRIBED' ? ch : null
          if (sendChannel) api.voiceReady?.()
        } else if (status === 'SUBSCRIBED' && sendChannel) api.voiceReady?.()
      })
  }
  function listen() {
    if (updates) return
    api.school = schoolDirectory(db, session.user.id)
    api.school.listen()
    updates = db.channel('hk:v1:updates', { config: { private: true } })
    updates
      .on('broadcast', { event: 'sync' }, ({ payload }) => {
        if (!Number.isSafeInteger(payload?.rev) || payload.rev <= desired) return
        desired = payload.rev
        const занят =
          view?.arena || view?.games.some((g) => !g.end && (g.w === view.me || g.b === view.me))
        const вЗале = view?.users.filter((p) => p.online).length || 1
        срокЧтения = performance.now() + (занят ? 0 : Math.random() * Math.min(1400, вЗале * 28))
      })
      .subscribe((status) => {
        subscribed = status === 'SUBSCRIBED'
        if (subscribed) lastRead = 0
      })
    window.addEventListener('online', () => {
      lastRead = 0
      backoff = 0
    })
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        lastRead = 0
        backoff = 0
      }
    })
    db.auth.onAuthStateChange((event, next) => {
      if (session && (event === 'SIGNED_OUT' || (next && next.user.id !== session.user.id)))
        location.reload()
    })
  }
  function channels() {
    const бой = view.arena?.phase === 'run'
    const люди = view.users.filter(
      (p) => p.online && p.uid && (!бой || view.arena.players.includes(p.id)),
    )
    const я = view.users.find((p) => p.id === view.me)
    const свой = session.user.id
    const прочие = люди.filter((p) => p.uid !== свой)
    const предел = бой ? прочие.length : слабое ? 12 : 20
    const важные = new Set(важныеКаналы)
    for (const c of api.school?.items || []) if (c.status === 'friend') важные.add(c.uid)
    const visible = new Set(
      прочие.length <= предел || !я
        ? прочие.map((p) => p.uid)
        : ближние(я, прочие, предел, важные, new Set(subs.keys())),
    )
    visible.add(свой)
    for (const [id, ch] of subs)
      if (!visible.has(id)) {
        subs.delete(id)
        pos.delete(id)
        гладкие.убрат(id)
        db.removeChannel(ch).catch(() => {})
      }
    for (const id of visible) if (!subs.has(id)) watch(id)
  }
  async function login(username, password) {
    let { data } = await db.auth.getSession()
    if (!data.session) {
      if (!username || !password) throw Error('Введи логин и пароль школы')
      const login = username.trim().toLowerCase(),
        email = login.includes('@') ? login : login + '@login.hodkonem.app'
      const result = await db.auth.signInWithPassword({ email, password })
      if (result.error)
        throw Error(
          result.error.status === 400
            ? 'Проверь логин и пароль'
            : 'Не удалось войти. Проверь интернет.',
        )
      data = result.data
    }
    session = data.session
    await db.realtime.setAuth(session.access_token)
    listen()
  }
  function publish(req, now) {
    if (!req || view?.arena?.phase === 'run' || !sendChannel || !req.pos || document.hidden) return
    // Keep six base slots on the deployed edge and send the outfit with live position.
    const data = {
      ...req.pos,
      elf: req.pos.avatar >= 6,
      avatar: req.pos.avatar % 6,
      air: req.air || null,
      car: req.car || null,
    }
    const msg = JSON.stringify(data),
      стоял = msg === прошлаяПоза,
      elapsed = now - lastSent,
      вЗале = view?.users.filter((p) => p.online).length || 1
    прошлаяПоза = msg
    if (
      elapsed < шагОтправки(вЗале, !!(data.air || data.car)) ||
      (msg === lastPacket && elapsed < 1800)
    )
      return
    lastPacket = msg
    lastSent = now
    data.t = Math.round(now)
    if (стоял) data.s = 1
    sendChannel.send({ type: 'broadcast', event: 'pos', payload: data }).catch(() => {})
  }
  setInterval(() => {
    if (session && view && api.pose) publish(api.pose(), performance.now())
  }, 45)
  async function call(req) {
    if (!session) throw Error('Войди в аккаунт школы')
    let n = performance.now()
    if (!api.pose) publish(req, n)
    const g = view?.games.find((g) => !g.end && (g.w === view.me || g.b === view.me))
    const nearFlag =
      g &&
      g.limit &&
      g.time[g.moves.length % 2 ? 'b' : 'w'] - (view.now + n - responseAt - g.since) < 800
    const fallback =
      !subscribed || !sendChannel || [...subs.values()].some((ch) => ch.state !== 'joined')
    const interval = document.hidden
      ? 16000
      : view?.arena
        ? view.arena.phase === 'wait'
          ? 1550
          : fallback
            ? 2000
            : 4800
        : fallback
          ? g
            ? 1300
            : 2400
          : nearFlag
            ? 750
            : g
              ? 4800
              : 13500
    if (
      req.op ||
      !view ||
      (n >= backoff &&
        (n - lastRead >= interval || (desired > rev && n - lastRead > 180 && n >= срокЧтения)))
    ) {
      const { car, air, ...payload } = req
      if (req.pos) payload.pos = { ...координатыЗала(req.pos), avatar: req.pos.avatar % 6 }
      try {
        let data, error
        for (let attempt = 0; attempt < (req.op === 'join' ? 3 : 1); attempt++) {
          ;({ data, error } = await db.functions.invoke('hk-palace', {
            body: { ...payload, op: req.op || 'sync' },
            signal: AbortSignal.timeout(15000),
          }))
          const занят = error?.context?.status === 409 || /Зал занят/.test(data?.error || '')
          if (!занят || req.op !== 'join' || attempt === 2) break
          await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 800))
        }
        if (error) {
          if (error.context?.status === 401) throw Error('Сессия истекла. Обнови страницу.')
          throw Error('Нет связи с дворцом. Повторяем подключение…')
        }
        if (data.error) throw Error(data.error)
        view = { ...data.view, users: data.view.users.map((p) => координатыЗала(p, true)) }
        rev = data.rev
        lastRead = responseAt = performance.now()
        backoff = 0
        channels()
      } catch (e) {
        backoff = performance.now() + 2300
        throw e
      }
    }
    n = performance.now()
    return {
      ...view,
      now: view.now + n - responseAt,
      users: view.users.map((p) => {
        const m = pos.get(p.uid)
        if (p.id === view.me) return { ...p, ...req.pos }
        if (!m || n - m.at > 5500) return p
        return {
          ...p,
          ...m.data,
          air: req.air && n - m.at < 2500 ? m.data.air : null,
          car: req.car && n - m.at < 2900 ? m.data.car : null,
        }
      }),
    }
  }
  return Object.assign(api, {
    avatar: callback?.avatar,
    google: (i) => selectGoogle(db.auth, i),
    finishGoogle: () => completeGoogle(db.auth, callback),
    voice: (payload) => {
      if (!sendChannel || sendChannel.state !== 'joined') return false
      sendChannel.send({ type: 'broadcast', event: 'voice', payload }).catch(() => {})
      return true
    },
    transmit: (payload) => {
      if (!sendChannel) return false
      sendChannel.send({ type: 'broadcast', event: 'play', payload }).catch(() => {})
      return true
    },
    hosted: true,
    online: true,
    движение: (uid, сейчас) => гладкие.взят(uid, сейчас),
    закрепит: (набор) => {
      важныеКаналы = набор
    },
    наСвязи: (uid) => subs.get(uid)?.state === 'joined' && !!sendChannel,
    мойКлюч: () => session?.user.id,
    child: false,
    mode: 'Ход Конём · онлайн',
    login,
    call,
    ready: async () => !!(await db.auth.getSession()).data.session,
    logout: async () => {
      try {
        if (view) await call({ op: 'leave' })
      } catch {}
      await db.auth.signOut({ scope: 'local' })
      location.reload()
    },
  })
}
