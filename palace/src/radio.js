import track from '../assets/palace.mp3'
import { identity, seal, unseal } from './voice-frames.js'
export function soundDesk(net, dock, getState) {
  const ui = document.createElement('div')
  ui.className = 'audioButtons'
  const opts = document.createElement('div')
  opts.className = 'soundOptions'
  opts.hidden = true
  dock.append(ui, opts)
  const el = (tag, title, parent = opts) => {
    const node = document.createElement(tag)
    node.textContent = title
    parent.append(node)
    return node
  }
  const sound = el('button', '', ui)
  sound.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 17V5l12-2v12M8 9l12-2"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></svg>'
  sound.setAttribute('aria-label', 'Музыка и рация')
  const ptt = el('button', 'Говорить', ui)
  ptt.hidden = true
  const feedback = el('span', '', ui)
  feedback.hidden = true
  const bar = el('div', '')
  el('strong', 'Звук во дворце', bar)
  const close = el('button', '×', bar)
  close.setAttribute('aria-label', 'Закрыть настройки звука')
  let context,
    volume,
    music,
    loading,
    enabled = false,
    playing = false,
    musical = true,
    level = 20
  const station = el('button', 'Музыка')
  const gain = el('input', '')
  gain.type = 'range'
  gain.min = 0
  gain.max = 65
  gain.setAttribute('aria-label', 'Громкость музыки')
  try {
    musical = localStorage.getItem('hk.music') !== 'off'
    level = Number(localStorage.getItem('hk.volume') ?? 20)
  } catch {}
  gain.value = String(level)
  const meter = el('button', '')
  const meterLabel = () => {
    meter.textContent =
      'FPS в полёте · ' + (document.body.classList.contains('showAirFPS') ? 'вкл.' : 'выкл.')
  }
  meter.onclick = () => {
    document.body.classList.toggle('showAirFPS')
    meterLabel()
  }
  meterLabel()
  const listen = el('button', 'Включить рацию')
  const target = el('select', '')
  target.setAttribute('aria-label', 'Кому говорить')
  const status = el('p', '')
  el(
    'small',
    net.online
      ? 'Включите рацию у обоих игроков. Выбери адресата и удерживай кнопку. Приём слышен, пока рация включена.'
      : 'Для рации войди в общий зал.',
  )
  if (!net.online) listen.hidden = target.hidden = true
  let duckUntil = 0,
    held = null,
    quietTimer
  function mix() {
    station.textContent = musical ? 'Музыка · вкл.' : 'Музыка · выкл.'
    if (!volume) return
    const duck = held !== null || performance.now() < duckUntil
    volume.gain.setTargetAtTime(
      musical && !document.hidden ? (level / 100) * (duck ? 0.1 : 1) : 0,
      context.currentTime,
      0.07,
    )
  }
  function report(text, ms = 3000) {
    clearTimeout(quietTimer)
    feedback.hidden = !text
    feedback.textContent = text
    if (ms) quietTimer = setTimeout(() => (feedback.hidden = true), ms)
  }
  async function resume() {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)()
      volume = context.createGain()
      volume.gain.value = 0
      volume.connect(context.destination)
    }
    if (context.state !== 'running') await context.resume()
    mix()
    return context
  }
  async function play() {
    if (!playing || document.hidden || !musical) return
    try {
      await resume()
      if (!loading)
        loading = fetch(track)
          .then((r) => {
            if (!r.ok) throw Error()
            return r.arrayBuffer()
          })
          .then((buf) => context.decodeAudioData(buf))
      const musicBuffer = await loading
      if (music || !musical || document.hidden) return
      music = context.createBufferSource()
      music.buffer = musicBuffer
      music.loop = true
      music.connect(volume)
      music.start()
    } catch {
      loading = null
      status.textContent = 'Не удалось включить музыку. Нажми ещё раз.'
    }
  }
  for (const id of ['enter', 'short'])
    document.getElementById(id).addEventListener('click', () => {
      playing = true
      play()
    })
  document.addEventListener(
    'pointerdown',
    () => {
      if (
        !dock.hidden &&
        (!playing || context?.state !== 'running' || (!music && musical && !loading))
      ) {
        playing = true
        play()
        if (enabled) resume().catch(() => {})
      }
    },
    true,
  )
  station.onclick = () => {
    musical = !musical
    playing = true
    try {
      localStorage.setItem('hk.music', musical ? 'on' : 'off')
    } catch {}
    if (musical) play()
    else {
      music?.stop()
      music = null
    }
    mix()
  }
  gain.oninput = () => {
    level = Number(gain.value)
    try {
      localStorage.setItem('hk.volume', String(level))
    } catch {}
    mix()
  }
  mix()
  const peers = new Map(),
    sources = new Map()
  const myUID = () => getState()?.users.find((v) => v.id === getState().me)?.uid
  const friend = (uid) => net.school?.get(uid)?.status === 'friend'
  const members = () => {
    const v = getState()
    if (!v) return []
    return v.users.filter(
      (p) =>
        p.uid &&
        p.id !== v.me &&
        p.online &&
        (v.arena?.phase !== 'run' ||
          (v.arena.players.includes(p.id) && !v.arena.left.includes(p.id))),
    )
  }
  let self,
    stream,
    source,
    mic,
    moduleReady,
    limit,
    seq = 0,
    generation = 0,
    selected = '',
    stamp = '',
    sending = false
  function hello(ask = false) {
    if (enabled && self && !document.hidden) net.voice?.({ type: 'hello', pub: self.pub, ask })
  }
  function refresh() {
    const list = members()
    for (const [uid, peer] of peers)
      if (!list.some((p) => p.uid === uid) || Date.now() - peer.at > 26500) drop(uid)
    const ready = list.filter((p) => peers.get(p.uid)?.key)
    const friends = list.filter((p) => friend(p.uid))
    const key = JSON.stringify([
      enabled,
      friends.map((p) => [p.uid, p.name, !!peers.get(p.uid)?.key]),
      ready.length,
      selected,
    ])
    if (stamp === key) return
    stamp = key
    target.replaceChildren()
    target.add(new Option('Выбери адресата', ''))
    target.add(new Option('Всем в комнате (' + ready.length + ')', 'all'))
    for (const p of friends)
      target.add(new Option(p.name + (peers.get(p.uid)?.key ? '' : ' · рация выкл.'), p.uid))
    target.value = selected
    if (!target.value) {
      selected = ''
      stop()
      target.value = ''
    }
    target.disabled = !enabled
    listen.textContent = enabled ? 'Выключить рацию' : 'Включить рацию'
    ptt.hidden = !enabled || !selected
    if (held === null) idle()
    status.textContent = enabled ? 'На связи · ' + ready.length : 'Микрофон выключен'
  }
  function idle() {
    const name = members().find((p) => p.uid === selected)?.name
    ptt.textContent = selected === 'all' ? 'Говорить всем' : 'Говорить · ' + (name || 'другу')
    ptt.classList.remove('talk')
  }
  function drop(uid) {
    peers.delete(uid)
    for (const [s, id] of sources)
      if (id === uid) {
        s.stop()
        sources.delete(s)
      }
    if (selected === uid) stop()
  }
  function clearAudio() {
    for (const s of sources.keys()) s.stop()
    sources.clear()
    for (const p of peers.values()) p.next = 0
  }
  function stop() {
    if (held === null) return
    held = null
    clearTimeout(limit)
    if (mic) {
      mic.port.onmessage = null
      mic.disconnect()
      mic = null
    }
    source?.disconnect()
    source = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    mix()
    idle()
  }
  function disable() {
    ++generation
    if (enabled) net.voice?.({ type: 'bye' })
    enabled = false
    stop()
    self = null
    peers.clear()
    clearAudio()
    selected = ''
    refresh()
  }
  async function enable() {
    if (enabled) return
    const epoch = ++generation
    listen.disabled = true
    try {
      await resume()
      if (!context.audioWorklet || !navigator.mediaDevices?.getUserMedia) throw Error()
      if (!moduleReady) moduleReady = context.audioWorklet.addModule(PALACE_MIC)
      await moduleReady
      const keys = await identity()
      if (epoch !== generation) return
      self = keys
      enabled = true
      seq = 0
      hello(true)
      refresh()
    } catch {
      moduleReady = null
      status.textContent = 'Рация недоступна. Открой игру по HTTPS в Safari или Chrome.'
    } finally {
      listen.disabled = false
    }
  }
  listen.onclick = () => (enabled ? disable() : enable())
  target.onchange = () => {
    stop()
    selected = target.value
    refresh()
    if (selected) opts.hidden = true
  }
  sound.onclick = () => {
    opts.hidden = !opts.hidden
    refresh()
  }
  close.onclick = () => {
    opts.hidden = true
  }
  net.voiceReady = () => hello(true)
  net.onVoice = async (uid, data) => {
    if (!enabled || document.hidden || !self || !data) return
    const p = members().find((u) => u.uid === uid)
    if (!p) return
    const peer = peers.get(uid)
    try {
      if (data.type === 'bye') {
        drop(uid)
        refresh()
        return
      }
      if (data.type === 'hello') {
        if (typeof data.pub !== 'string' || data.pub.length !== 88) return
        if (peer?.pub === data.pub) peer.at = Date.now()
        else {
          const current = { pub: data.pub, at: Date.now(), last: -1, next: 0 }
          peers.set(uid, current)
          current.key = await self.peer(data.pub)
        }
        if (
          data.ask &&
          (!peer || peer.pub !== data.pub || Date.now() - (peer.replied || 0) > 1200)
        ) {
          peers.get(uid).replied = Date.now()
          hello()
        }
        refresh()
        return
      }
      if (
        data.type !== 'frame' ||
        !peer?.key ||
        data.seq <= peer.last ||
        !['all', 'friend'].includes(data.mode) ||
        (data.mode === 'friend' && !friend(uid)) ||
        context.state !== 'running'
      )
        return
      const bytes = await unseal(data, peer.key, uid, myUID())
      if (
        !bytes ||
        bytes.length !== 1920 ||
        data.seq <= peer.last ||
        peers.get(uid) !== peer ||
        !enabled ||
        document.hidden
      )
        return
      peer.last = data.seq
      peer.at = Date.now()
      const now = context.currentTime
      if (peer.next > now + 0.65 || sources.size > 18) return
      const buf = context.createBuffer(1, bytes.length, 12000),
        samples = buf.getChannelData(0)
      for (let i = 0; i < bytes.length; i++) {
        const v = (bytes[i] - 128) / 127
        samples[i] = (Math.sign(v) * Math.expm1(Math.log(256) * Math.abs(v))) / 255
      }
      const s = context.createBufferSource()
      s.buffer = buf
      s.connect(context.destination)
      sources.set(s, uid)
      s.onended = () => {
        s.disconnect()
        sources.delete(s)
      }
      const at = peer.next > now ? peer.next : now + 0.09
      s.start(at)
      peer.next = at + buf.duration
      duckUntil = performance.now() + 820
      mix()
      setTimeout(mix, 850)
      report('В эфире · ' + p.name, 900)
    } catch {
      /* Ignore malformed or stale session frames. */
    }
  }
  const targets = () =>
    members()
      .filter(
        (p) =>
          peers.get(p.uid)?.key && (selected === 'all' || (selected === p.uid && friend(p.uid))),
      )
      .map((p) => [p.uid, peers.get(p.uid).key])
  async function press(e) {
    e.preventDefault()
    if (e.button !== 0 || held !== null || !enabled || !selected || document.hidden) return
    if (!targets().length) {
      report('Нет слушателей. Другу нужно включить рацию.')
      hello(true)
      return
    }
    ptt.setPointerCapture(e.pointerId)
    const token = (held = { id: e.pointerId })
    ptt.textContent = 'Микрофон…'
    try {
      await resume()
      if (held !== token) return
      const input = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      if (held !== token || document.hidden) {
        input.getTracks().forEach((t) => t.stop())
        return
      }
      stream = input
      stream.getAudioTracks()[0].onended = stop
      source = context.createMediaStreamSource(input)
      mic = new AudioWorkletNode(context, 'palace-mic', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
      })
      mic.port.onmessage = async ({ data }) => {
        if (held !== token || sending) return
        const to = targets()
        if (!to.length) {
          stop()
          return
        }
        sending = true
        try {
          const frame = await seal(data, ++seq, myUID(), to, selected === 'all' ? 'all' : 'friend')
          if (held === token && !net.voice(frame)) {
            stop()
            report('Рация потеряла связь')
          }
        } catch {
          stop()
          report('Не удалось передать голос')
        } finally {
          sending = false
        }
      }
      source.connect(mic)
      mic.connect(context.destination)
      ptt.textContent = selected === 'all' ? 'Эфир · всем' : 'Эфир · другу'
      ptt.classList.add('talk')
      mix()
      limit = setTimeout(() => {
        stop()
        report('Нажми снова для продолжения')
      }, 30000)
    } catch {
      if (held === token) {
        stop()
        report('Проверь разрешение микрофона в браузере')
      }
    }
  }
  ptt.oncontextmenu = (e) => e.preventDefault()
  ptt.onpointerdown = press
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    ptt.addEventListener(type, (e) => {
      if (e.pointerId === held?.id) stop()
    })
  window.addEventListener('blur', stop)
  window.addEventListener('pagehide', () => {
    stop()
    clearAudio()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop()
      clearAudio()
      context?.suspend().catch(() => {})
    } else {
      if (enabled || (musical && playing)) resume().catch(() => {})
      hello(true)
      play()
    }
  })
  setInterval(() => {
    if (enabled) {
      hello()
      refresh()
    }
  }, 9000)
  return {
    update: () => {
      if (enabled || !opts.hidden) refresh()
    },
    friend: async (uid) => {
      stop()
      opts.hidden = false
      await enable()
      if (enabled && friend(uid)) {
        selected = uid
        refresh()
        opts.hidden = false
      }
    },
  }
}
