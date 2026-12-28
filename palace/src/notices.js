import { modes } from './games.js'
export function notices({ net, send, arc, unlock }) {
  const dock = document.createElement('aside')
  dock.id = 'palaceDock'
  dock.hidden = true
  const box = document.createElement('div')
  box.className = 'postbox'
  box.setAttribute('aria-live', 'polite')
  dock.append(box)
  document.body.append(dock)
  let current = null,
    expanded = false,
    stamp = '',
    cacheKey = '',
    dismissed = []
  const entries = new Map()
  const activeDialogs = []
  const mount = () => {
    const open = [...document.querySelectorAll('dialog[open]')]
    for (let i = activeDialogs.length - 1; i >= 0; i--)
      if (!open.includes(activeDialogs[i])) activeDialogs.splice(i, 1)
    for (const dialog of open) if (!activeDialogs.includes(dialog)) activeDialogs.push(dialog)
    const target = activeDialogs.at(-1) || document.body
    if (dock.parentNode !== target) target.append(dock)
  }
  new MutationObserver((changes) => {
    if (
      changes.some(
        (m) =>
          m.type === 'attributes' ||
          m.target === document.body ||
          m.target instanceof HTMLDialogElement,
      )
    )
      mount()
  }).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['open'],
  })
  const make = (tag, text, parent = box) => {
    const e = document.createElement(tag)
    e.textContent = text
    parent.append(e)
    return e
  }
  const button = (label, fn, parent) => {
    const b = make('button', label, parent)
    b.type = 'button'
    b.onclick = fn
    return b
  }
  const remember = (key) => {
    if (!key || dismissed.includes(key)) return
    dismissed = [...dismissed.slice(-199), key]
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(dismissed))
    } catch {}
  }
  function clear(id, key = entries.get(id)?.key) {
    remember(key)
    if (entries.get(id)?.key === key) entries.delete(id)
    if (current === id && !entries.has(id)) {
      current = null
      expanded = false
    }
    paint()
  }
  function add(n) {
    if (dismissed.includes(n.key)) return
    if (!expanded && entries.get(n.id)?.key !== n.key && ['dm', 'chat'].includes(n.kind))
      current = n.id
    entries.set(n.id, n)
  }
  function paint() {
    if (!entries.has(current)) {
      current = entries.keys().next().value
      expanded = false
    }
    const n = entries.get(current)
    const next = JSON.stringify([n, entries.size, expanded])
    if (next === stamp) return
    stamp = next
    const draft = box.querySelector('input'),
      old = draft?.value,
      focus = draft === document.activeElement
    const reuse = box.dataset.owner === current
    box.replaceChildren()
    box.hidden = !n
    if (!n) return
    box.dataset.owner = current
    box.classList.toggle('expanded', expanded)
    const row = make('div', '')
    const title = button(
      n.title + ' · ' + n.name,
      () => {
        expanded = !expanded
        unlock()
        paint()
      },
      row,
    )
    title.className = 'postTitle'
    title.setAttribute('aria-expanded', String(expanded))
    if (entries.size > 1)
      button(
        '+' + (entries.size - 1),
        () => {
          const ids = [...entries.keys()]
          current = ids[(ids.indexOf(current) + 1) % ids.length]
          expanded = false
          paint()
        },
        row,
      ).setAttribute('aria-label', 'Следующее уведомление')
    button('×', () => clear(n.id, n.key), row).setAttribute('aria-label', 'Скрыть уведомление')
    if (!expanded) return
    const error = make('small', '')
    const act = async (fn) => {
      if (box.hasAttribute('aria-busy')) return
      box.setAttribute('aria-busy', 'true')
      try {
        if ((await fn()) === false) throw Error()
        clear(n.id, n.key)
      } catch {
        error.textContent = 'Не получилось. Проверь связь или открой заявки.'
      } finally {
        box.removeAttribute('aria-busy')
      }
    }
    if (n.expired) {
      make('p', 'Приглашение больше не действует.')
      return
    }
    if (n.kind === 'invite') {
      const a = make('a', 'Открыть приглашение в школе ↗')
      a.href = '/invite/' + n.code
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.onclick = () => clear(n.id, n.key)
    } else if (n.kind === 'dm' || n.kind === 'chat') {
      const code = /^\[INVITE:([A-Z0-9]{6})\]$/.exec(n.text)?.[1]
      if (code) {
        const a = make('a', 'Открыть приглашение в шахматы ↗')
        a.href = '/invite/' + code
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
      } else make('p', n.text)
      const form = make('form', '')
      const field = make('input', '', form)
      field.placeholder = 'Быстрый ответ'
      field.maxLength = 240
      field.value = reuse ? old || '' : ''
      field.setAttribute('aria-label', field.placeholder)
      if (focus && reuse) field.focus()
      make('button', 'Ответить', form).type = 'submit'
      form.onsubmit = (e) => {
        e.preventDefault()
        const text = field.value.trim()
        if (!text) return
        act(async () => {
          if (n.kind === 'chat') return send({ op: 'chat', text, to: n.target })
          await net.school.write(n.target, text)
          await net.school.markRead(n.target, n.ids).catch(() => {})
        })
      }
    } else {
      const actions = make('div', '')
      for (const yes of [true, false])
        button(
          yes ? 'Принять' : 'Отклонить',
          () =>
            act(() => {
              if (n.kind === 'school')
                return net.school.change(n.target, yes ? 'accept' : 'decline')
              if (n.kind === 'arcade') return arc.act(yes ? 'join' : 'decline', { code: n.code })
              if (n.kind === 'friend') return send({ op: yes ? 'friend' : 'reject', to: n.target })
              return send({ op: yes ? 'accept' : 'decline', to: n.target, inv: n.inv })
            }),
          actions,
        )
    }
  }
  function update(v) {
    const me = v.users.find((p) => p.id === v.me)
    if (!me) return
    const key = 'hk.notices.' + (me.uid || v.me)
    if (cacheKey !== key) {
      cacheKey = key
      try {
        dismissed = JSON.parse(sessionStorage.getItem(key) || '[]')
      } catch {
        dismissed = []
      }
      if (!Array.isArray(dismissed)) dismissed = []
    }
    const name = (id) => v.users.find((p) => p.id === id)?.name || 'Игрок'
    const active = new Set()
    const incoming = (n) => {
      active.add(n.id)
      add({ ...n, key: n.id })
    }
    for (const i of net.school?.invites || []) {
      if (Date.parse(i.created_at) + 180000 > Date.now())
        incoming({
          id: 'schoolGame' + i.id,
          kind: 'invite',
          title: 'Шахматы ' + i.tc_min + '+' + i.tc_inc,
          code: i.invite_code,
          name: i.name,
        })
    }
    for (const c of net.school?.items || []) {
      if (c.status === 'incoming')
        incoming({
          id: 'school' + c.relation,
          kind: 'school',
          title: 'Заявка в друзья',
          name: c.name,
          target: c.uid,
        })
      if (c.status === 'friend' && c.latest) {
        if (
          net.school.invites.some(
            (i) => i.host_id === c.uid && c.latest.text === '[INVITE:' + i.invite_code + ']',
          )
        ) {
          remember('m' + c.latest.id)
          continue
        }
        add({
          id: 'dm' + c.uid,
          key: 'm' + c.latest.id,
          kind: 'dm',
          target: c.uid,
          title: 'Новое сообщение',
          name: c.name,
          text: c.latest.text,
          ids: c.unreadIds,
        })
      }
    }
    const chats = new Map()
    for (const m of v.chat) chats.set(m.from === v.me ? m.to : m.from, m)
    for (const [id, m] of chats)
      if (m.to === v.me)
        add({
          id: 'chat' + id,
          key: 'h' + m.id + '_' + m.at,
          kind: 'chat',
          target: id,
          title: 'Чат зала',
          name: name(id),
          text: m.text,
        })
    for (const id of v.requests)
      incoming({
        id: 'room' + id,
        kind: 'friend',
        target: id,
        title: 'Заявка в друзья',
        name: name(id),
      })
    for (const i of v.invites)
      if (i.to === v.me)
        incoming({
          id: 'inv' + i.id + '_' + i.end,
          kind: 'chess',
          inv: i.id,
          target: i.from,
          title: 'Шахматы ' + i.tc,
          name: name(i.from),
        })
    for (const i of v.arcadeInvites || [])
      incoming({
        id: 'arc' + i.code,
        kind: 'arcade',
        title: modes[i.mode],
        code: i.code,
        name: name(i.host),
      })
    for (const [id, n] of entries) {
      if (n.kind === 'dm') {
        if (net.school?.get(n.target)?.status !== 'friend') entries.delete(id)
      } else if (n.kind === 'chat') {
        if (chats.get(n.target)?.to !== v.me) entries.delete(id)
      } else if (!active.has(id)) {
        if (
          n.kind === 'chess' &&
          n.inv &&
          v.games.some((g) => [g.w, g.b].includes(v.me) && [g.w, g.b].includes(n.target))
        )
          entries.delete(id)
        else if (n.kind === 'arcade' && v.arena?.code === n.code) entries.delete(id)
        else if (n.kind === 'arcade' || n.kind === 'chess' || n.kind === 'invite') n.expired = true
        else entries.delete(id)
      }
    }
    dock.hidden = false
    paint()
  }
  for (const event of ['keydown', 'keyup', 'pointerdown', 'click'])
    dock.addEventListener(event, (e) => e.stopPropagation())
  return { dock, update, clear }
}
