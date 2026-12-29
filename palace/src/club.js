import { пределЗала } from './пространство.js'
import { Chess } from 'chess.js'
export const controls = ['1+0', '3+0', '3+2', '5+0', '5+3', '10+0', '15+10', '∞']
export const gestures = ['Привет!', 'Радость', 'Думаю…', 'Рукопожатие']
const trim = (t, n) =>
  String(t ?? '')
    .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .trim()
    .slice(0, n)
function requireIt(ok, msg = 'Действие недоступно') {
  if (!ok) throw Error(msg)
}
export class Club {
  constructor(now = () => Date.now(), capacity = 48) {
    this.now = now
    this.capacity = Math.max(48, Math.min(100, Math.floor(Number(capacity) || 48)))
    this.users = new Map()
    this.games = []
    this.seq = 1
    this.invitations = []
  }
  join(info = {}) {
    this.tick()
    requireIt(this.users.size < this.capacity, 'Зал заполнен')
    const id = this.seq++,
      name = trim(info.name, 18) || 'Игрок ' + id
    let u = {
      id,
      name,
      avatar: 0,
      status: 'Давай сыграем!',
      elo: null,
      level: 1,
      x: ((id % 5) - 2) * 1.85,
      y: -7,
      z: 0,
      face: 0,
      emote: '',
      until: 0,
      seen: this.now(),
      friends: [],
      requests: [],
      blocked: [],
      events: [],
      chat: [],
      table: 0,
    }
    if ([...this.users.values()].some((p) => p.name === name))
      u.name = name.slice(0, 12) + ' · ' + id
    this.users.set(id, u)
    return id
  }
  event(u, text, from = 0, kind = 'people', table = 0) {
    u.events.unshift({ text, from, kind, table, id: this.seq++ })
    u.events.length = Math.min(25, u.events.length)
  }
  online(p) {
    return this.now() - p.seen < 35000
  }
  can(p, q) {
    return (
      p &&
      q &&
      q !== p &&
      !p.denied?.includes(q.uid) &&
      !q.denied?.includes(p.uid) &&
      !p.blocked.includes(q.id) &&
      !q.blocked.includes(p.id)
    )
  }
  tick() {
    let n = this.now()
    this.invitations = this.invitations.filter((v) => v.end > n)
    for (let g of this.games)
      if (!g.end) {
        if (g.limit && g.time[g.board.turn()] <= n - g.since)
          this.end(
            g,
            g.board.turn() === 'w' ? 'Время вышло · Победа чёрных' : 'Время вышло · Победа белых',
          )
        else if ([g.w, g.b].some((id) => n - this.users.get(id).seen > 100000))
          this.end(g, 'Игрок отключился · Партия остановлена')
      }
    this.games = this.games
      .filter((g) => !g.end)
      .concat(this.games.filter((g) => g.end && n - g.finished < 3600000).slice(-40))
    for (let p of this.users.values()) if (n - p.seen > 3600000 && !p.table) this.users.delete(p.id)
    if (this.users.size >= this.capacity)
      for (let p of this.users.values())
        if (!p.table && n - p.seen > 100000) {
          this.users.delete(p.id)
          break
        }
    for (let p of this.users.values())
      for (let k of ['friends', 'requests', 'blocked'])
        p[k] = p[k].filter((id) => this.users.has(id))
  }
  end(g, text) {
    if (g.end) return
    g.finished = this.now()
    g.end = text
    for (let id of [g.w, g.b]) {
      const p = this.users.get(id)
      p.table = 0
      this.event(p, text, 0, 'result', g.id)
    }
  }
  call(id, req = {}) {
    const n = this.now()
    this.tick()
    const p = this.users.get(id)
    requireIt(p, 'Сессия завершена. Открой игру заново.')
    p.seen = n
    const q = this.users.get(req.to),
      op = req.op
    if (req.air === null) p.air = null
    else if (req.air) {
      let { x, y, z, yaw, pitch, bank, speed } = req.air
      if (
        [x, y, z, yaw, pitch, bank, speed].every(Number.isFinite) &&
        Math.max(Math.abs(x), Math.abs(z)) <= 30000 &&
        y >= 0 &&
        y <= 6600 &&
        Math.abs(yaw) < 1e5 &&
        Math.abs(pitch) <= 1.2 &&
        Math.abs(bank) <= 1.3 &&
        speed >= 0 &&
        speed <= 360
      )
        p.air = { x, y, z, yaw, pitch, bank, speed, at: n }
    }
    if (req.pos) {
      const { x, y, z, face, avatar } = req.pos
      if ([x, y, z, face].every(Number.isFinite) && Math.hypot(x, y) <= пределЗала && z >= 0 && z < 20)
        Object.assign(p, { x, y, z, face })
      if (Number.isInteger(avatar) && avatar >= 0 && avatar < 12) p.avatar = avatar
    }
    const pair = () => requireIt(this.can(p, q), 'Нет связи с игроком')
    const ready = () => {
      pair()
      requireIt(this.online(q), 'Игрок вышел')
      requireIt(!p.table && !q.table, 'Один из игроков уже за столом')
    }
    if (op === 'name') {
      const nick = trim(req.name, 18)
      requireIt(
        nick && !Array.from(this.users.values()).some((u) => u !== p && u.name === nick),
        'Ник пуст или занят',
      )
      p.name = nick
      p.status = trim(req.status, 42)
    }
    if (op === 'clear') p.events = []
    if (op === 'gesture') {
      requireIt(gestures.includes(req.text))
      p.emote = req.text
      p.until = n + 4200
      if (q && this.can(p, q)) {
        this.event(q, p.name + ' · ' + req.text, id, 'person')
        if (req.text === gestures[3] && q.emote === req.text && q.until > n && q.hand === p.id) {
          p.emote = q.emote = 'Дали пять!'
          q.until = p.until
        }
        p.hand = q.id
      }
    }
    if (op === 'block') {
      requireIt(q && p !== q)
      if (!p.blocked.includes(q.id)) p.blocked.push(q.id)
      for (let a of [p, q]) {
        const other = a === p ? q.id : p.id
        for (let k of ['requests', 'friends']) a[k] = a[k].filter((v) => v !== other)
        a.events = a.events.filter((e) => e.from !== other)
      }
      this.invitations = this.invitations.filter(
        (v) => ![id, q.id].includes(v.from) || ![id, q.id].includes(v.to),
      )
    }
    if (op === 'unblock') p.blocked = p.blocked.filter((v) => v !== req.to)
    if (op === 'friend') {
      pair()
      requireIt(!p.friends.includes(q.id), 'Уже друзья')
      if (p.requests.includes(q.id)) {
        p.requests = p.requests.filter((v) => v !== q.id)
        q.requests = q.requests.filter((v) => v !== id)
        p.friends.push(q.id)
        q.friends.push(id)
        this.event(q, p.name + ' теперь в друзьях', id, 'person')
      } else if (!q.requests.includes(id)) {
        q.requests.push(id)
        this.event(q, p.name + ' хочет дружить', id, 'request')
      }
    }
    if (op === 'reject') {
      pair()
      p.requests = p.requests.filter((v) => v !== q.id)
    }
    if (op === 'chat') {
      pair()
      let text = trim(req.text, 240)
      requireIt(text, 'Напиши сообщение')
      requireIt(!p.last || n - p.last >= 350, 'Дай собеседнику время ответить')
      p.last = n
      let m = { id: this.seq++, from: id, to: q.id, text, at: n }
      for (let u of [p, q]) {
        u.chat.push(m)
        u.chat = u.chat.slice(-120)
      }
      this.event(q, 'Сообщение от ' + p.name, id, 'chat')
    }
    if (op === 'invite') {
      ready()
      requireIt(controls.includes(req.tc))
      requireIt(
        !this.invitations.some((v) => v.from === id && v.to === q.id),
        'Приглашение уже отправлено',
      )
      let v = {
        from: id,
        to: q.id,
        end: n + 90000,
        tc: req.tc,
        public: req.public === true,
        id: this.seq++,
      }
      this.invitations.push(v)
      this.event(q, p.name + ' зовёт играть · ' + v.tc, id, 'request')
    }
    if (['decline', 'accept', 'cancel'].includes(op)) {
      let v = this.invitations.find((v) => v.id === req.inv)
      requireIt(
        v &&
          (op === 'cancel' ? v.from === id : v.to === id) &&
          [v.from, v.to].includes(req.to) &&
          req.to !== id,
        'Приглашение истекло',
      )
      if (op === 'accept') {
        ready()
        const limit = v.tc === '∞' ? 0 : Number(v.tc.split('+')[0]) * 60000
        const g = {
          positions: { [new Chess().fen().split(' ').slice(0, 4).join(' ')]: 1 },
          id: this.seq++,
          w: v.from,
          b: v.to,
          names: [q.name, p.name],
          board: new Chess(),
          moves: [],
          tc: v.tc,
          public: v.public,
          limit,
          inc: Number(v.tc.split('+')[1] || 0) * 1000,
          time: { w: limit, b: limit },
          since: n,
          draw: 0,
          end: '',
        }
        this.games.push(g)
        p.table = q.table = g.id
        this.invitations = this.invitations.filter(
          (t) => ![id, q.id].includes(t.from) && ![id, q.id].includes(t.to),
        )
        this.event(q, p.name + ' принимает вызов', id, 'game', g.id)
      } else {
        this.invitations = this.invitations.filter((t) => t !== v)
        this.event(q, p.name + (op === 'cancel' ? ' отменяет вызов' : ' отклоняет вызов'), id)
      }
    }
    if (['move', 'resign', 'draw', 'noDraw'].includes(op)) {
      const g = this.games.find((g) => g.id === req.table)
      requireIt(
        g && !g.end && p.table === g.id && [g.w, g.b].includes(id),
        'Ты не участник этой партии',
      )
      const b = g.board,
        c = b.turn()
      if (op === 'resign') this.end(g, g.w === id ? 'Белые сдались' : 'Чёрные сдались')
      if (op === 'draw') {
        if (g.draw && g.draw !== id) this.end(g, 'Ничья по соглашению')
        else g.draw = id
      }
      if (op === 'noDraw' && g.draw !== id) g.draw = 0
      if (op === 'move') {
        requireIt(g[c] === id && req.ply === g.moves.length, 'Дождись своего хода')
        const m = b.moves({ verbose: true }).find((m) => m.lan === req.move)
        requireIt(m, 'Недопустимый ход')
        b.move(m.lan)
        g.moves.push(m.san)
        g.draw = 0
        if (g.limit) g.time[c] += g.inc - (n - g.since)
        g.since = n
        const k = b.fen().split(' ').slice(0, 4).join(' ')
        g.positions[k] = (g.positions[k] || 0) + 1
        if (g.positions[k] >= 3 || b.isGameOver())
          this.end(
            g,
            b.isCheckmate() ? (c === 'w' ? 'Мат · Победа белых' : 'Мат · Победа чёрных') : 'Ничья',
          )
      }
    }
    return this.view(p)
  }
  view(p) {
    const users = [...this.users.values()]
      .filter((u) => u === p || this.can(p, u))
      .map((u) => {
        const { id, name, status, elo, level, x, y, z, avatar, face, table } = u
        return {
          id,
          uid: u.uid,
          name,
          status,
          elo,
          level,
          x,
          y,
          z,
          avatar,
          face,
          table,
          air: p.air && u.air && this.now() - u.air.at < 2200 ? u.air : null,
          online: this.online(u),
          emote: u.until > this.now() ? u.emote : '',
          asked: u.requests.includes(p.id),
        }
      })
    const games = this.games
      .filter(
        (g) =>
          [g.w, g.b].includes(p.id) ||
          (g.public && users.some((u) => u.id === g.w) && users.some((u) => u.id === g.b)),
      )
      .map(({ board, positions, ...g }) => ({
        ...g,
        fen: board.fen(),
        moves: g.moves.slice(),
        time: { ...g.time },
      }))
    return JSON.parse(
      JSON.stringify({
        me: p.id,
        now: this.now(),
        users,
        games,
        friends: p.friends,
        requests: p.requests,
        blocked: p.blocked.map((id) => ({ id, name: this.users.get(id)?.name || 'Игрок' })),
        events: p.events,
        chat: p.chat.filter((m) => users.some((u) => u.id === (m.from === p.id ? m.to : m.from))),
        invites: this.invitations.filter((v) => [v.from, v.to].includes(p.id)),
      }),
    )
  }
}
