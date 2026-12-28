import { liteGame } from './compact.js'
import { Round } from './round.js'
import { launchRace } from './race.js'
import { launch } from './flight.js'
import { именаМест } from './жители.js'
export const modes = { air: 'Воздушный бой', race: 'Горное ралли', drive: 'Свободная езда' }
export function games(net, send, wall, unlock, solo, nick, compact) {
  const dlg = document.createElement('dialog')
  dlg.id = 'parties'
  document.body.append(dlg)
  const params = new URLSearchParams(location.search)
  let code = params.get('arena'),
    view,
    prev = '',
    mode,
    round,
    recipient,
    busy = false,
    lastError = ''
  dlg.oncancel = (e) => {
    if (view?.arena) e.preventDefault()
  }
  function text(tag, t, fn, cls) {
    const el = document.createElement(tag)
    el.textContent = t
    if (fn) el.onclick = fn
    if (cls) el.className = cls
    dlg.append(el)
    return el
  }
  const btn = (t, fn, cls = '') => text('button', t, fn, cls)
  const head = (t, sub) => {
    unlock()
    dlg.replaceChildren()
    text('small', 'ХОД КОНЁМ    /    ИГРОВОЙ ЗАЛ')
    text('h2', t)
    text('p', sub)
    if (!dlg.open) dlg.showModal()
  }
  function choose(m, id) {
    if (!net.online && m) {
      dlg.close()
      return solo(m)
    }
    if (view?.arena) {
      paint()
      return
    }
    recipient = id
    if (!m) {
      if (!net.online) head('Мини-игры', 'Тренировка с соперниками · без сети')
      else
        head(
          id ? 'Позвать · ' + nick(id) : 'Играть вместе',
          id
            ? 'Выбери игру для закрытой комнаты.'
            : 'Войди в общую очередь или собери друзей по ссылке.',
        )
      for (let k of Object.keys(modes)) btn(modes[k], () => choose(k, id), 'primary')
      btn('Закрыть', () => dlg.close())
      return
    }
    mode = m
    head(
      modes[m],
      m === 'air'
        ? 'Три очка прочности. Уклоняйся, выпускай ловушки и останься в воздухе последним.'
        : m === 'race'
          ? '12 км · 20 ворот. Побеждает лучшее время с учётом штрафов.'
          : 'Катайся с друзьями без финиша и таймера. Выйти можно в любой момент.',
    )
    if (!id) btn('Быстрая игра · 5 мест', () => act('open', { mode: m }), 'primary')
    btn(
      id ? 'Пригласить ' + nick(id) : 'Комната с друзьями · 2–5',
      async () => {
        if ((await act('private', { mode: m })) && id && view.arena) await act('invite', { to: id })
      },
      id ? 'primary' : '',
    )
    text('p', 'В открытой игре через 15 секунд места займут соперники. В закрытой играют только приглашённые.')
    if (!id)
      btn(
        compact ? 'Тренировка с соперниками' : m === 'air' ? 'Миссии и свободный полёт' : 'Обычный гараж',
        () => {
          dlg.close()
          solo(m)
        },
      )
    btn('Другой режим', () => choose(null, id))
    btn('Закрыть', () => dlg.close())
  }
  let lastAct = 0
  async function act(action, more = {}) {
    if (busy) return false
    busy = true
    lastError = ''
    const payload = { op: 'arena', act: action, code: view?.arena?.code, ...more }
    try {
      if (Date.now() - lastAct < 220) await new Promise((r) => setTimeout(r, 230))
      const ok = await send(payload)
      lastAct = Date.now()
      if (!ok && dlg.open)
        text('p', lastError || 'Не удалось выполнить действие. Попробуй ещё раз.', null, 'problem')
      return ok
    } finally {
      busy = false
    }
  }
  function paint() {
    const r = view.arena
    if (!r) return
    const ids = r.players.filter((i) => !r.left.includes(i)),
      host = r.host === view.me
    if (r.phase === 'run') {
      if (dlg.open) dlg.close()
      if (round) {
        round.r = r
        return
      }
      document.getElementById('panel')?.close()
      unlock()
      round = new Round(r, view.me, net, wall, act)
      const leave = () => {
        if (round) act('exit')
      }
      if (compact) liteGame(round, r.mode, nick(view.me))
      else if (r.mode === 'air')
        launch(leave, {
          profile: () => view.users.find((p) => p.id === view.me),
          pilots: () => [],
          publish: () => {},
          round,
        })
      else launchRace(leave, { round, drivers: () => round?.cars || [], publish: () => {} })
      return
    }
    if (r.phase === 'over') {
      const winner = r.names[r.slots.indexOf(r.winner)]
      head(
        !r.winner ? 'Ничья' : r.winner === view.me ? 'Победа!' : 'Поражение',
        (winner ? 'Победитель · ' + winner + ' · ' : '') + r.reason,
      )
      text('p', modes[r.mode] + '   /   ' + r.names.join('  ·  '))
      const votes = r.again.filter((i) => ids.includes(i)).length
      if (ids.length >= 2 || !r.private) {
        const voted = r.again.includes(view.me)
        const b = btn(
          (voted ? 'Ждём остальных' : 'Реванш') + ' · ' + votes + ' / ' + ids.length,
          () => act('again', { round: r.round }),
          'primary',
        )
        b.disabled = voted
      }
      btn('Вернуться во дворец', () => act('exit'))
      return
    }
    head(modes[r.mode], (r.private ? 'Закрытая комната' : 'Общий подбор') + ' · ' + ids.length + ' из 5')
    const names = ids.map((id) => nick(id) + (id === r.host ? '  ·  ведущий' : ''))
    for (const name of names) text('div', name, null, 'seat')
    const counter = text('p', '')
    counter.id = 'startIn'
    if (r.private) {
      if (host)
        btn(
          ids.length < 2
            ? 'Ждём друга'
            : 'Начать · ' + ids.length + (ids.length === 5 ? ' игроков' : ' игрока'),
          () => act('start'),
          'primary',
        ).disabled = ids.length < 2
      btn('Скопировать ссылку на комнату', async (e) => {
        const url = location.origin + location.pathname + '?arena=' + r.code
        try {
          await navigator.clipboard.writeText(url)
          e.target.textContent = 'Ссылка скопирована'
        } catch {
          prompt('Ссылка для друга', url)
        }
      })
      const others = view.users.filter((p) => p.online && !p.table && !ids.includes(p.id))
      for (const p of others) {
        const sent = r.invited.includes(p.id)
        btn((sent ? 'Приглашение отправлено · ' : 'Пригласить · ') + p.name, () =>
          act('invite', { to: p.id }),
        ).disabled = sent
      }
    }
    btn('Выйти из комнаты', () => act('exit'))
  }
  setInterval(() => {
    const r = view?.arena,
      el = document.getElementById('startIn')
    if (!r || !el || r.phase !== 'wait') return
    const t = Math.max(0, Math.ceil((r.until - wall()) / 1000))
    el.textContent = r.private
      ? 'На сбор друзей осталось ' + t + ' с'
      : 'Подбор · ' + t + ' с. Затем места займут соперники и начнётся отсчёт.'
  }, 250)
  function sync(s) {
    const before = view?.arena
    view = s
    const r = s.arena
    if (r?.names && r.slots?.some((место) => место < 0)) {
      r.names = именаМест(r)
      const первый = r.slots.findIndex((место) => место < 0)
      if (спутник && первый === 1 && !r.names.includes(спутник)) r.names[первый] = спутник
    }
    if (!r && before) спутник = ''
    if (round && (r?.phase !== 'run' || r.round !== round.r.round)) {
      const old = round
      round = null
      old.stop?.()
      unlock()
    }
    if (r) {
      if (round) round.r = r
      const stamp = JSON.stringify([
        r,
        r.phase === 'wait' && s.users.filter((p) => p.online).map((p) => p.id),
      ])
      if (prev !== stamp) {
        prev = stamp
        paint()
      }
    } else {
      prev = ''
      if (before) {
        dlg.close()
        unlock()
      }
      if (net.online && code && /^[0-9a-f]{12}$/.test(code)) {
        const inviteCode = code
        code = null
        history.replaceState(null, '', location.pathname)
        setTimeout(() => {
          head('Приглашение в игру', 'Войди в закрытую комнату друга.')
          btn('Присоединиться', () => act('join', { code: inviteCode }), 'primary')
          btn('Закрыть', () => dlg.close())
        }, 250)
      }
    }
  }
  net.receiveRound = (id, payload) => round?.receive(id, payload)
  let спутник = ''
  async function vmeste(m, имя) {
    спутник = имя
    if (!net.online) return solo(m, имя)
    if (view?.arena) return paint()
    mode = m
    head(modes[m], 'Ищем места для игры…')
    if (!(await act('open', { mode: m }))) btn('Закрыть', () => dlg.close())
  }
  return {
    choose,
    vmeste,
    sync,
    act,
    active: () => !!round || dlg.open,
    error: (t) => {
      lastError = t
    },
  }
}
