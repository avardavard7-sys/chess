import { Club } from './club.js'
export function connection() {
  const hash = new URLSearchParams(location.hash.slice(1))
  const room = hash.get('room'),
    hosted = location.protocol === 'http:' && room
  const child = !!window.opener && hash.has('guest') && !hosted
  const local = hosted || child ? null : new Club()
  let session = '',
    id,
    request = 0
  const peers = new Map(),
    queue = new Map()
  function addPlayer(data) {
    const id = local.join(data)
    if (id === 1) {
      let p = local.users.get(id)
      p.x = 0
      p.y = -11
      p.face = Math.PI
    }
    return id
  }
  function second() {
    if (child) return
    const link = new URL(location.href)
    if (!hosted) link.hash = 'guest=' + Math.random().toString(36).slice(2)
    const w = window.open(link.href, '_blank')
    if (w && !hosted) peers.set(w, { key: link.hash.slice(7) })
    return !!w
  }
  window.addEventListener('message', (e) => {
    let a = e.data
    if (!a || a.type !== 'hkclub') return
    if (child && e.source === opener && a.key === hash.get('guest')) {
      const pending = queue.get(a.request)
      if (!pending) return
      queue.delete(a.request)
      if (a.error) pending.reject(Error(a.error))
      else pending.resolve(a.view)
    } else if (local && peers.has(e.source)) {
      const peer = peers.get(e.source)
      if (!peer || peer.key !== a.key) return
      const reply = { type: 'hkclub', key: a.key, request: a.request }
      try {
        if (!peer.id) peer.id = addPlayer(a.action)
        reply.view = local.call(peer.id, a.action)
      } catch (err) {
        reply.error = err.message
      }
      e.source.postMessage(reply, '*')
    }
  })
  async function call(action) {
    if (hosted) {
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), 5000)
      try {
        const res = await fetch('/play', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Room': room },
          body: JSON.stringify({ action, token: session }),
          signal: controller.signal,
        })
        let data = await res.json()
        if (data.error) throw Error(data.error)
        session = data.token
        return data.view
      } finally {
        clearTimeout(timer)
      }
    }
    if (child) {
      let n = ++request
      return new Promise((resolve, reject) => {
        queue.set(n, { resolve, reject })
        window.opener.postMessage({ type: 'hkclub', key: hash.get('guest'), request: n, action }, '*')
        setTimeout(() => {
          if (queue.delete(n)) reject(Error('Нет связи с главной вкладкой'))
        }, 25000)
      })
    }
    if (!id) id = addPlayer(action)
    for (const [w, p] of peers)
      if (w.closed) {
        if (p.id && local.users.has(p.id)) local.users.get(p.id).seen = local.now() - 36000
        peers.delete(w)
      }
    return local.call(id, action)
  }
  return {
    sync(action) {
      if (!id) id = addPlayer(action)
      return local.call(id, action)
    },
    mode: hosted ? 'Комната в сети' : child ? 'Гостевая вкладка' : 'Свои вкладки',
    hosted,
    child,
    call,
    second,
  }
}
