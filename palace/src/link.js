import { schoolDirectory } from './school.js'
import { googleReturn, selectGoogle, completeGoogle } from './google.js'
import { createBrowserClient } from '@supabase/ssr'
import { connection as offline } from './offline-link.js'
import { URL_SCHOOL, PUBLIC_KEY } from './config.js'
const finite = (v, m) => Number.isFinite(v) && Math.abs(v) <= m
export function packet(d) {
  if (
    !d ||
    !finite(d.x, 50) ||
    !finite(d.y, 50) ||
    !finite(d.z, 24) ||
    d.z < 0 ||
    !finite(d.face, 1e6) ||
    !Number.isInteger(d.avatar) ||
    d.avatar < 0 ||
    d.avatar > 5
  )
    return null
  const { x, y, z, face, avatar, air: a, car: m } = d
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
  return { x, y, z, face, avatar: d.elf === true ? avatar + 6 : avatar, air, car }
}
export function connection() {
  if (location.protocol === 'file:' || new URLSearchParams(location.search).has('solo'))
    return offline()
  const callback = googleReturn()
  const db = createBrowserClient(URL_SCHOOL, PUBLIC_KEY, { auth: { flowType: 'pkce' } })
  const api = {}
  const pos = new Map(),
    subs = new Map()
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
        if (data && subs.get(uid) === ch) pos.set(uid, { data, at: performance.now() })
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
        if (Number.isSafeInteger(payload?.rev)) desired = Math.max(desired, payload.rev)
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
    const visible = new Set(
      view.users
        .filter(
          (p) => p.online && (view.arena?.phase !== 'run' || view.arena.players.includes(p.id)),
        )
        .map((p) => p.uid),
    )
    for (const [id, ch] of subs)
      if (!visible.has(id)) {
        subs.delete(id)
        pos.delete(id)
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
    if (view?.arena?.phase === 'run' || !sendChannel || !req.pos || document.hidden) return
    // Keep six base slots on the deployed edge and send the outfit with live position.
    const data = {
      ...req.pos,
      elf: req.pos.avatar >= 6,
      avatar: req.pos.avatar % 6,
      air: req.air || null,
      car: req.car || null,
    }
    const msg = JSON.stringify(data),
      elapsed = now - lastSent
    if (
      elapsed < Math.max(data.air || data.car ? 125 : 165, subs.size * 13) ||
      (msg === lastPacket && elapsed < 1800)
    )
      return
    lastPacket = msg
    lastSent = now
    sendChannel.send({ type: 'broadcast', event: 'pos', payload: data }).catch(() => {})
  }
  async function call(req) {
    if (!session) throw Error('Войди в аккаунт школы')
    let n = performance.now()
    publish(req, n)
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
      (n >= backoff && (n - lastRead >= interval || (desired > rev && n - lastRead > 180)))
    ) {
      const { car, air, ...payload } = req
      if (req.pos) payload.pos = { ...req.pos, avatar: req.pos.avatar % 6 }
      try {
        const { data, error } = await db.functions.invoke('hk-palace', {
          body: { ...payload, op: req.op || 'sync' },
          signal: AbortSignal.timeout(15000),
        })
        if (error) {
          if (error.context?.status === 401) throw Error('Сессия истекла. Обнови страницу.')
          throw Error('Нет связи с дворцом. Повторяем подключение…')
        }
        if (data.error) throw Error(data.error)
        view = data.view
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
