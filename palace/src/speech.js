const synth = globalThis.speechSynthesis
const key = (c) => 'coachRU2-' + c.id
const memory = {}
function get(k) {
  if (k in memory) return memory[k]
  try {
    return localStorage.getItem(k) || ''
  } catch {
    return ''
  }
}
function set(k, v) {
  memory[k] = v
  try {
    localStorage.setItem(k, v)
  } catch {}
}
let token = 0,
  active = null,
  utterance = null
let muted = get('coachMute') === 'yes'
export function stopVoice() {
  token++
  active = null
  utterance = null
  try {
    synth?.cancel()
  } catch {}
}
export function identify(v) {
  const n = v.name.toLowerCase()
  if (
    /female|александра|alexandra|женск|milena|милена|irina|ирина|svetlana|светлана|katya|катя|alyona|алёна|alena|алина|елена|elena|tatiana|татьяна|дарья|dariya|ксе[н]|kseni|natalia|наталья|maria|мария|siri.*жен/.test(
      n,
    )
  )
    return 'aliya'
  if (
    /\bmale\b|мужск|pavel|павел|yuri|юрий|дмитри|dmitr|mikhail|михаил|maxim|максим|artem|арт[её]м|yegor|егор|александр|aleksandr|sergei|сергей/.test(
      n,
    )
  )
    return 'pavel'
  return ''
}
function voices() {
  try {
    return (synth?.getVoices() || []).filter(
      (v) =>
        v.localService && /^ru([-_]|$)/i.test(v.lang) && !/espeak|robot|festival|flite/i.test(v.name),
    )
  } catch {
    return []
  }
}
function choices(c) {
  const rank = (v) => (/natural|premium|enhanced|улучш|нейро|нейраль|neural/i.test(v.name) ? 2 : 1)
  const other = get('coachRU2-' + (c.id === 'aliya' ? 'pavel' : 'aliya'))
  const vs = voices().filter(
    (v) => (!identify(v) || identify(v) === c.id) && (!other || other !== v.voiceURI),
  )
  return vs.sort((a, b) => rank(b) - rank(a))
}
function choose(c) {
  const vs = choices(c)
  return vs.find((v) => v.voiceURI === get(key(c))) || vs.find((v) => identify(v) === c.id)
}
function notice(text) {
  const n = document.querySelector('.speechNote')
  if (n) n.textContent = text
}
function unavailable(c) {
  if (choices(c).length)
    return 'Устройство не указало пол голоса. Выбери и прослушай его в разделе «Голос».'
  return (
    'Для ' +
    (c.id === 'aliya' ? 'Алии нужен женский' : 'Павла нужен мужской') +
    ' русский голос. Установи его на устройстве и нажми «Повторить».'
  )
}
export function speak(c, msg, force = false) {
  stopVoice()
  if (muted && !force) return
  let id = token
  active = [c, msg]
  const start = () => {
    if (id !== token) return
    const voice = choose(c)
    if (!voice || !globalThis.SpeechSynthesisUtterance) return notice(unavailable(c))
    try {
      const chunks = msg.speech
        .trim()
        .match(/[^.!?]+[.!?]?/g)
        ?.reduce((list, s) => {
          if (list.length && list.at(-1).length + s.length < 130) list[list.length - 1] += s
          else list.push(s)
          return list
        }, []) || [msg.speech]
      let n = 0
      function next() {
        if (id !== token || n >= chunks.length) return
        const u = (utterance = new SpeechSynthesisUtterance(chunks[n++].trim()))
        u.voice = voice
        u.lang = voice.lang
        u.rate = 1
        u.pitch = 1
        u.onend = () => {
          if (id === token) next()
        }
        let started = false
        u.onstart = () => {
          started = true
          if (id === token) notice('')
        }
        u.onerror = () => {
          if (id === token) notice('Устройство не прочитало реплику. Выбери другой голос.')
        }
        synth.resume?.()
        synth.speak(u)
        setTimeout(() => {
          if (!started && id === token && u === utterance)
            notice('Если звука нет, проверь громкость и нажми «Повторить».')
        }, 3500)
      }
      next()
    } catch {
      notice('Проверь голос в настройках устройства.')
    }
  }
  if (!voices().length && synth) setTimeout(start, 600)
  else start()
}
function el(p, tag, t, click) {
  let b = document.createElement(tag)
  p.append(b)
  if (t) b.textContent = t
  if (click) b.onclick = click
  return b
}
export function voiceUI(c, msg, card) {
  const nav = el(card, 'div')
  nav.className = 'toolrow'
  const label = () => (muted ? 'Включить звук' : 'Звук вкл.')
  const toggle = el(nav, 'button', label(), () => {
    muted = !muted
    set('coachMute', muted ? 'yes' : 'no')
    toggle.textContent = label()
    if (muted) {
      stopVoice()
      notice('')
    } else speak(c, msg)
  })
  el(nav, 'button', 'Повторить', () => speak(c, msg, true))
  const settings = el(card, 'div')
  settings.hidden = true
  settings.className = 'voiceSettings'
  const note = el(card, 'div')
  note.className = 'speechNote'
  note.setAttribute('aria-live', 'polite')
  const open = el(nav, 'button', 'Голос', () => {
    settings.hidden = !settings.hidden
    open.setAttribute('aria-expanded', String(!settings.hidden))
    load()
  })
  function load() {
    settings.replaceChildren()
    const l = el(settings, 'label', c.id === 'aliya' ? 'Алия · женский голос' : 'Павел · мужской голос')
    const vs = choices(c)
    if (vs.length) {
      const s = el(l, 'select')
      if (!choose(c)) {
        let o = el(s, 'option', 'Выбери голос')
        o.value = ''
        o.disabled = true
        o.selected = true
      }
      for (let v of vs) {
        let o = el(s, 'option', v.name)
        o.value = v.voiceURI
        o.selected = v.voiceURI === choose(c)?.voiceURI
      }
      s.onchange = () => {
        set(key(c), s.value)
        notice('')
        speak(c, msg, true)
      }
    } else el(settings, 'div', unavailable(c))
  }
  if (!muted && !choose(c)) note.textContent = unavailable(c)
}
synth?.addEventListener?.('voiceschanged', () => {
  if (active && !utterance && choose(active[0])) speak(...active)
})
