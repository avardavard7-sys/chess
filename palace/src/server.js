import { arcade } from './rooms.js'
import { Club } from './club.js'
import { Chess } from 'chess.js'

const operations = new Set([
  'arena',
  'join',
  'sync',
  'name',
  'clear',
  'gesture',
  'block',
  'unblock',
  'friend',
  'reject',
  'chat',
  'invite',
  'decline',
  'accept',
  'cancel',
  'move',
  'resign',
  'draw',
  'noDraw',
  'leave',
])
export function step(snapshot, uid, req, now = Date.now(), capacity = 48) {
  const { room, name, elo, blocks } = snapshot,
    c = new Club(() => now, capacity)
  if (!operations.has(req?.op)) throw Error('Неизвестная команда')
  c.users = new Map((room.users || []).map((p) => [p.id, p]))
  c.games = (room.games || []).map(({ fen, ...g }) => ({ ...g, board: new Chess(fen) }))
  c.seq = room.seq || 1
  c.invitations = room.invitations || []
  const active = c.games.filter((g) => !g.end).length
  c.tick()
  let p = [...c.users.values()].find((u) => u.uid === uid)
  const rejoining = !p
  if (!p) {
    if (!['join', 'sync'].includes(req.op)) throw Error('Войди в зал снова')
    p = c.users.get(c.join({ name: name || 'Ученик' }))
    p.uid = uid
    p.elo = elo
  }
  const wake =
    rejoining || req.op === 'join' || !c.online(p) || c.games.filter((g) => !g.end).length !== active
  const update = req.op !== 'sync' || wake || now - p.seen > 12500
  if (req.op !== 'sync' && req.op !== 'join' && req.op !== 'leave') {
    if (p.actionAt && now - p.actionAt < 140) throw Error('Подожди секунду')
    p.actionAt = now
  }
  p.denied = blocks || []
  p.elo = elo
  if (name)
    p.name =
      String(name)
        .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, ' ')
        .trim()
        .slice(0, 22) || 'Ученик ' + p.id
  const visible = (id) => c.can(p, c.users.get(id))
  p.requests = p.requests.filter(visible)
  p.friends = p.friends.filter(visible)
  c.invitations = c.invitations.filter((v) => c.can(c.users.get(v.from), c.users.get(v.to)))
  if (req.op === 'name') {
    p.status = String(req.status || '')
      .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim()
      .slice(0, 42)
    req = { ...req, op: 'sync' }
  }
  if (
    ['invite', 'accept'].includes(req.op) &&
    (room.rooms || []).some((t) =>
      [p.id, req.to].some((id) => t.players.includes(id) && !t.left.includes(id)),
    )
  )
    throw Error('Игрок в игровой комнате')
  c.call(p.id, { ...req, air: null })
  if (req.op === 'leave') p.seen = now - 35001
  const m = arcade(c, room.rooms || [], p, req, now)
  const view = c.view(p)
  view.arena = m.arena
  view.arcadeInvites = m.invitations
  view.events = view.events.filter((e) => !e.from || visible(e.from))
  return {
    view,
    update: update || m.dirty,
    notify: m.dirty || wake || req.op !== 'sync' || (!!p.actionAt && p.actionAt === now),
    nextroom: {
      rooms: m.rooms,
      users: [...c.users.values()],
      seq: c.seq,
      invitations: c.invitations,
      games: c.games.map(({ board, ...g }) => ({ ...g, fen: board.fen() })),
    },
  }
}
