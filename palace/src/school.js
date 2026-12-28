// Never turn a school account into a room occupant. Room IDs are short lived.
// The persistent identity shared by the school and the hall is the Auth UUID.
export function relations(uid, rows, profiles) {
  const profilesById = new Map(profiles.map((p) => [p.id, p]))
  const result = new Map()
  for (const row of rows) {
    const incoming = row.friend_id === uid
    if (!incoming && row.user_id !== uid) continue
    const other = incoming ? row.user_id : row.friend_id
    if (!other || other === uid || !['accepted', 'pending'].includes(row.status)) continue
    const status = row.status === 'accepted' ? 'friend' : incoming ? 'incoming' : 'outgoing'
    const previous = result.get(other)
    if (previous && (previous.status === 'friend' || status === 'outgoing')) continue
    const p = profilesById.get(other)
    result.set(other, {
      uid: other,
      relation: row.id,
      name: p?.username || 'Игрок школы',
      elo: p?.elo_rating ?? null,
      status,
    })
  }
  return [...result.values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'ru') || a.uid.localeCompare(b.uid),
  )
}

export function friendsInHall(contacts, users, query = '') {
  const occupants = new Map(users.filter((u) => u.uid && u.online).map((u) => [u.uid, u]))
  const term = query.trim().toLowerCase()
  return contacts
    .filter((c) => c.status === 'friend' && c.name.toLowerCase().includes(term))
    .map((c) => ({ ...c, player: occupants.get(c.uid) }))
    .sort(
      (a, b) =>
        Number(!!b.player) - Number(!!a.player) ||
        b.unread - a.unread ||
        a.name.localeCompare(b.name, 'ru'),
    )
}

async function checked(request) {
  const { data, error } = await request
  if (error) throw error
  return data
}

export function schoolDirectory(db, uid) {
  const directory = { items: [], loading: true, error: false, version: 0, mail: 0 }
  let syncing,
    dirty = false,
    stamp = '',
    timer,
    updated = 0
  const busy = new Set()
  const read = async () => {
    const [rows, unread] = await Promise.all([
      checked(
        db
          .from('friendships')
          .select('id,user_id,friend_id,status')
          .or('user_id.eq.' + uid + ',friend_id.eq.' + uid)
          .in('status', ['accepted', 'pending']),
      ),
      checked(db.from('messages').select('sender_id').eq('receiver_id', uid).eq('read', false)).catch(
        () => [],
      ),
    ])
    const ids = Array.from(new Set(rows.map((r) => (r.user_id === uid ? r.friend_id : r.user_id))))
    const profiles = []
    for (let i = 0; i < ids.length; i += 80) {
      profiles.push(
        ...(await checked(
          db
            .from('profiles')
            .select('id,username,elo_rating')
            .in('id', ids.slice(i, i + 80)),
        )),
      )
    }
    const counts = new Map()
    for (const { sender_id } of unread) counts.set(sender_id, (counts.get(sender_id) || 0) + 1)
    return relations(uid, rows, profiles).map((c) => ({
      ...c,
      unread: c.status === 'friend' ? counts.get(c.uid) || 0 : 0,
    }))
  }
  function refresh(force = false) {
    if (syncing) {
      if (force) dirty = true
      return syncing
    }
    if (!force && Date.now() - updated < 10000) return
    syncing = (async () => {
      do {
        dirty = false
        try {
          directory.items = await read()
          directory.error = false
        } catch {
          directory.error = true
        }
        directory.loading = false
        updated = Date.now()
        const key = JSON.stringify([directory.items, directory.error])
        if (key !== stamp) {
          stamp = key
          directory.version++
        }
      } while (dirty)
    })().finally(() => {
      syncing = null
    })
    return syncing
  }
  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(() => refresh(true), 250)
  }
  function listen() {
    refresh(true)
    const channel = db.channel('palace-school:' + uid)
    for (const col of ['user_id', 'friend_id']) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friendships', filter: col + '=eq.' + uid },
        schedule,
      )
    }
    for (const col of ['sender_id', 'receiver_id']) {
      channel.on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: col + '=eq.' + uid },
        () => {
          directory.mail++
          schedule()
        },
      )
    }
    channel.subscribe()
    window.addEventListener('online', schedule)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) schedule()
    })
    setInterval(() => {
      if (!document.hidden) {
        refresh()
        directory.mail++
      }
    }, 30000)
  }
  const get = (other) => directory.items.find((c) => c.uid === other)
  async function change(other, op) {
    if (!other || other === uid || busy.has(other)) return false
    busy.add(other)
    try {
      await refresh(true)
      if (directory.error) throw Error()
      const current = get(other)
      if (op === 'request' && !current) {
        await checked(
          db.from('friendships').insert({ user_id: uid, friend_id: other, status: 'pending' }),
        )
      } else if (current?.status === 'incoming' && ['accept', 'decline'].includes(op)) {
        const table = db.from('friendships')
        const result = await checked(
          (op === 'accept' ? table.update({ status: 'accepted' }) : table.delete())
            .eq('id', current.relation)
            .eq('friend_id', uid)
            .eq('user_id', other)
            .eq('status', 'pending')
            .select('id'),
        )
        if (!result.length) throw Error()
      } else return false
      return true
    } finally {
      busy.delete(other)
      await refresh(true)
    }
  }
  async function messages(other) {
    if (get(other)?.status !== 'friend') throw Error()
    const data = await checked(
      db
        .from('messages')
        .select('id,sender_id,text,created_at,read')
        .or(
          'and(sender_id.eq.' +
            uid +
            ',receiver_id.eq.' +
            other +
            '),and(sender_id.eq.' +
            other +
            ',receiver_id.eq.' +
            uid +
            ')',
        )
        .order('created_at', { ascending: false })
        .limit(50),
    )
    return data.reverse().map((m) => ({ ...m, mine: m.sender_id === uid }))
  }
  async function markRead(other, ids) {
    if (!ids.length) return
    await checked(
      db
        .from('messages')
        .update({ read: true })
        .eq('sender_id', other)
        .eq('receiver_id', uid)
        .eq('read', false)
        .in('id', ids),
    )
    schedule()
  }
  async function write(other, text) {
    await refresh(true)
    if (directory.error || get(other)?.status !== 'friend' || !text.trim() || text.length > 240)
      throw Error()
    await checked(db.from('messages').insert({ sender_id: uid, receiver_id: other, text: text.trim() }))
    directory.mail++
  }
  return Object.assign(directory, { listen, refresh, get, change, messages, markRead, write })
}
