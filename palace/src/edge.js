import { step } from './server.js'
const base = Deno.env.get('SUPABASE_URL'),
  key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  capacity = Number(Deno.env.get('HK_PALACE_CAPACITY')) || 48
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
}
const reply = (v, status = 200) => Response.json(v, { headers: cors, status })
async function rpc(name, args) {
  const r = await fetch(base + '/rest/v1/rpc/hk_palace_' + name + '_v1', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  if (!r.ok) throw Error('Database')
  return r.json()
}
Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (request.method !== 'POST') return reply({ error: 'POST' }, 405)
  const token = request.headers.get('Authorization')
  if (!token?.startsWith('Bearer ') || token.length > 8192)
    return reply({ error: 'Войди в аккаунт школы' }, 401)
  try {
    const user = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: token } })
    if (!user.ok) return reply({ error: 'Войди в аккаунт школы заново' }, 401)
    const { id, is_anonymous, role } = await user.json()
    if (!id || is_anonymous || role !== 'authenticated')
      return reply({ error: 'Нужен аккаунт школы' }, 403)
    let action
    try {
      const reader = request.body.getReader(),
        decoder = new TextDecoder()
      let bytes = 0,
        t = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        bytes += value.length
        if (bytes > 3072) {
          await reader.cancel()
          return reply({ error: 'Слишком большой запрос' }, 413)
        }
        t += decoder.decode(value, { stream: true })
      }
      action = JSON.parse(t + decoder.decode())
    } catch {
      return reply({ error: 'Нет команды' }, 400)
    }
    for (let i = 0; i < 18; i++) {
      const s = await rpc('read', { actor: id })
      if (!s) return reply({ error: 'Профиль школы не найден' }, 403)
      let result
      try {
        result = step(s, id, action, Date.now(), capacity)
      } catch (e) {
        return reply({ error: e.message.slice(0, 90) })
      }
      const { view, update, notify, nextroom } = result
      if (!update || (await rpc('commit', { expected: s.rev, nextroom, notify_room: notify })))
        return reply({ view, rev: s.rev + Number(update) })
      await new Promise((resolve) => setTimeout(resolve, 25 + Math.random() * Math.min(350, 50 + i * 35)))
    }
    return reply({ error: 'Зал занят. Повтори действие.' }, 409)
  } catch {
    return reply({ error: 'Ошибка связи с залом' }, 503)
  }
})
