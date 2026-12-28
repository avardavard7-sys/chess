const ensure = (valid, msg = 'Комната уже изменилась') => {
  if (!valid) throw Error(msg)
}
export function arcade(
  c,
  rooms,
  p,
  a,
  n,
  gen = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12),
) {
  let dirty = false
  const list = (r) => r.players.filter((i) => !r.left.includes(i))
  const mine = () => rooms.find((r) => list(r).includes(p.id))
  function finish(r, win, reason) {
    r.winner = win
    r.reason = reason
    r.phase = 'over'
    r.until = n + 90000
    r.again = []
    dirty = true
  }
  function drop(r, id) {
    if (r.left.includes(id)) return
    r.left.push(id)
    dirty = true
    const ids = list(r)
    if (r.phase === 'wait') {
      r.players = ids
      r.left = []
    }
    if (r.host === id) r.host = ids[0]
    if (!ids.length) r.phase = 'gone'
    else if (r.phase === 'run' && ids.length === 1 && r.mode !== 'drive' && r.players.length > 1)
      finish(r, ids[0], 'Соперники вышли')
    else if (r.phase === 'over' && r.private && ids.length < 2) r.reason = 'Соперник покинул комнату'
  }
  function start(r) {
    r.players = list(r)
    r.left = []
    r.round = c.seq++
    r.host = r.players[0]
    r.phase = 'run'
    r.start = n + 8000
    r.again = []
    r.winner = 0
    r.reason = ''
    r.slots = r.players.concat(
      r.private ? [] : Array.from({ length: 5 - r.players.length }, (_, j) => -101 - j),
    )
    r.names = r.slots.map((i) => (i < 0 ? 'Игрок ' + (-i - 100) : c.users.get(i)?.name || 'Игрок'))
    r.invited = []
    dirty = true
  }
  for (const r of rooms) {
    for (const i of list(r)) {
      const u = c.users.get(i)
      if (!u || !c.online(u) || u.table) drop(r, i)
    }
    if (r.phase === 'wait' && !r.private && n >= r.until) start(r)
    if ((r.phase === 'wait' && r.private && n > r.until) || (r.phase === 'over' && n > r.until)) {
      r.phase = 'gone'
      dirty = true
    }
    if (r.phase === 'run' && r.mode !== 'drive' && n - r.start > 1200000) finish(r, 0, 'Время вышло')
  }
  rooms = rooms.filter((r) => r.phase !== 'gone')
  if (a.op === 'arena') {
    const { act, mode } = a
    let r = mine()
    ensure(!p.table, 'Сначала заверши партию')
    const fits = (r) =>
      r.phase === 'wait' && r.players.length < 5 && r.players.every((i) => c.can(p, c.users.get(i)))
    if (['open', 'private', 'join'].includes(act)) {
      ensure(!r, 'Сначала выйди из текущей комнаты')
      if (act === 'join') {
        r = rooms.find((t) => t.code === a.code && t.private)
        ensure(r && fits(r), 'Комната уже стартовала, заполнена или закрыта')
      } else {
        ensure(['air', 'race', 'drive'].includes(mode), 'Выбери игру')
        if (act === 'open') r = rooms.find((t) => t.mode === mode && !t.private && fits(t))
        if (!r) {
          r = {
            code: gen(),
            host: p.id,
            private: act === 'private',
            mode,
            players: [],
            left: [],
            invited: [],
            again: [],
            phase: 'wait',
            until: n + (act === 'open' ? 15000 : 300000),
          }
          rooms.push(r)
        }
      }
      r.players.push(p.id)
      dirty = true
      if (r.players.length === 5 && !r.private) start(r)
    } else if (act === 'decline') {
      const t = rooms.find((v) => v.code === a.code && v.invited.includes(p.id))
      if (t) {
        t.invited = t.invited.filter((i) => i !== p.id)
        dirty = true
      }
    } else {
      ensure(r && a.code === r.code)
      if (act === 'exit') drop(r, p.id)
      else if (act === 'start') {
        ensure(
          r.host === p.id && r.private && r.phase === 'wait' && r.players.length >= 2,
          'Подожди друга',
        )
        start(r)
      } else if (act === 'invite') {
        const q = c.users.get(a.to)
        ensure(
          r.phase === 'wait' &&
            r.private &&
            q &&
            c.online(q) &&
            !q.table &&
            r.players.every((i) => c.can(c.users.get(i), q)) &&
            !rooms.some((t) => list(t).includes(a.to)),
          'Игрок занят',
        )
        ensure(!r.invited.includes(q.id), 'Уже приглашён')
        r.invited.push(q.id)
        dirty = true
      } else if (act === 'result') {
        ensure(
          r.phase === 'run' &&
            r.host === p.id &&
            r.round === a.round &&
            n >= r.start &&
            r.mode !== 'drive',
        )
        ensure(a.win === 0 || (r.slots.includes(a.win) && !r.left.includes(a.win)))
        ensure(r.mode !== 'race' || n - r.start >= 185000, 'Финиш до прохождения трассы')
        finish(r, a.win, r.mode === 'race' ? 'Финиш' : 'Бой окончен')
      } else if (act === 'again') {
        ensure(r.phase === 'over' && r.round === a.round)
        if (!r.again.includes(p.id)) {
          r.again.push(p.id)
          dirty = true
        }
        if (list(r).every((i) => r.again.includes(i)) && (!r.private || list(r).length > 1)) start(r)
      } else ensure(false)
    }
  }
  if (a.op === 'leave' && mine()) drop(mine(), p.id)
  const r = mine()
  const invitations = rooms
    .filter(
      (t) =>
        !r &&
        t.phase === 'wait' &&
        t.invited.includes(p.id) &&
        t.players.every((i) => c.can(p, c.users.get(i))),
    )
    .map((t) => ({ code: t.code, host: t.host, mode: t.mode }))
  return { rooms: rooms.filter((t) => t.phase !== 'gone'), arena: r || null, invitations, dirty }
}
