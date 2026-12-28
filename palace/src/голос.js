import мелодия from '../assets/palace.mp3'
import { identity, seal, unseal } from './voice-frames.js'

const СЕРВЕРЫ = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]
const ПРЕДЕЛ = 8
const ЗАПАС = 4

export function звукПулт(net, док, взятСостояние, настройки = {}) {
  const кнопки = document.createElement('div')
  кнопки.className = 'audioButtons'
  const музПанел = document.createElement('div')
  музПанел.className = 'soundOptions'
  музПанел.hidden = true
  const голПанел = document.createElement('div')
  голПанел.className = 'soundOptions voiceOptions'
  голПанел.hidden = true
  док.append(кнопки, музПанел, голПанел)
  const эл = (тег, текст, родитель) => {
    const узел = document.createElement(тег)
    узел.textContent = текст
    родитель.append(узел)
    return узел
  }
  const кнопкаЗвук = эл('button', '', кнопки)
  кнопкаЗвук.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 17V5l12-2v12M8 9l12-2"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></svg>'
  кнопкаЗвук.setAttribute('aria-label', 'Музыка')
  const кнопкаГолос = эл('button', 'Голос', кнопки)
  кнопкаГолос.className = 'voiceToggle'
  кнопкаГолос.hidden = !net.online
  const сообщение = эл('span', '', кнопки)
  сообщение.hidden = true
  const шапка = эл('div', '', музПанел)
  эл('strong', 'Звук во дворце', шапка)
  const закрытМуз = эл('button', '×', шапка)
  закрытМуз.setAttribute('aria-label', 'Закрыть настройки звука')
  let контекст,
    громкост,
    музыка,
    загрузка,
    включен = false,
    играет = false,
    музыкален = true,
    уровен = 20
  const станция = эл('button', 'Музыка', музПанел)
  const ползунок = эл('input', '', музПанел)
  ползунок.type = 'range'
  ползунок.min = 0
  ползунок.max = 65
  ползунок.setAttribute('aria-label', 'Громкость музыки')
  try {
    музыкален = localStorage.getItem('hk.music') !== 'off'
    уровен = Number(localStorage.getItem('hk.volume') ?? 20)
  } catch {}
  ползунок.value = String(уровен)
  const счетчик = эл('button', '', музПанел)
  const подписСчетчика = () => {
    счетчик.textContent =
      'FPS в полёте · ' + (document.body.classList.contains('showAirFPS') ? 'вкл.' : 'выкл.')
  }
  счетчик.onclick = () => {
    document.body.classList.toggle('showAirFPS')
    подписСчетчика()
  }
  подписСчетчика()
  const статусМуз = эл('p', '', музПанел)
  let тишеДо = 0,
    тихийТаймер
  function микс() {
    станция.textContent = музыкален ? 'Музыка · вкл.' : 'Музыка · выкл.'
    if (!громкост) return
    const тише = performance.now() < тишеДо
    громкост.gain.setTargetAtTime(
      музыкален && !document.hidden ? (уровен / 100) * (тише ? 0.12 : 1) : 0,
      контекст.currentTime,
      0.07,
    )
  }
  function отчет(текст, мс = 3000) {
    clearTimeout(тихийТаймер)
    сообщение.hidden = !текст
    сообщение.textContent = текст
    if (мс) тихийТаймер = setTimeout(() => (сообщение.hidden = true), мс)
  }
  async function проснутся() {
    if (!контекст) {
      контекст = new (window.AudioContext || window.webkitAudioContext)()
      громкост = контекст.createGain()
      громкост.gain.value = 0
      громкост.connect(контекст.destination)
    }
    if (контекст.state !== 'running') await контекст.resume()
    микс()
    return контекст
  }
  async function запуститМузыку() {
    if (!играет || document.hidden || !музыкален) return
    try {
      await проснутся()
      if (!загрузка)
        загрузка = fetch(мелодия)
          .then((ответ) => {
            if (!ответ.ok) throw Error()
            return ответ.arrayBuffer()
          })
          .then((буфер) => контекст.decodeAudioData(буфер))
      const буферМузыки = await загрузка
      if (музыка || !музыкален || document.hidden) return
      музыка = контекст.createBufferSource()
      музыка.buffer = буферМузыки
      музыка.loop = true
      музыка.connect(громкост)
      музыка.start()
    } catch {
      загрузка = null
      статусМуз.textContent = 'Не удалось включить музыку. Нажми ещё раз.'
    }
  }
  станция.onclick = () => {
    музыкален = !музыкален
    играет = true
    try {
      localStorage.setItem('hk.music', музыкален ? 'on' : 'off')
    } catch {}
    if (музыкален) запуститМузыку()
    else {
      музыка?.stop()
      музыка = null
    }
    микс()
  }
  ползунок.oninput = () => {
    уровен = Number(ползунок.value)
    try {
      localStorage.setItem('hk.volume', String(уровен))
    } catch {}
    микс()
  }
  микс()

  const связи = new Map()
  const источники = new Map()
  let режим = 'все',
    поток = null,
    дорожка = null,
    микрофон = true,
    отказано = false,
    свой = null,
    эпоха = 0,
    ручной = false,
    номер = 0,
    отправляю = false,
    модуль = null,
    узелМик = null,
    истМик = null,
    анализМик = null,
    яГоворюДо = 0,
    хвост = 0,
    ждутЖеста = false,
    отпечаток = ''
  const буферУровня = new Uint8Array(256)
  const моё = () => net.мойКлюч?.() || взятСостояние()?.users.find((ч) => ч.id === взятСостояние().me)?.uid
  const участники = () => {
    const вид = взятСостояние()
    if (!вид) return []
    return вид.users.filter(
      (ч) =>
        ч.uid &&
        ч.id !== вид.me &&
        ч.online &&
        (вид.arena?.phase !== 'run' ||
          (вид.arena.players.includes(ч.id) && !вид.arena.left.includes(ч.id))),
    )
  }
  const шлю = (данные) => net.voice?.(данные) === true
  const слышуЕго = (uid) => режим === 'все' || режим === uid
  const говорюЕму = (uid) => включен && микрофон && (режим === 'все' || режим === uid)
  const наСвязи = (с) => с.pc?.connectionState === 'connected' || (с.запасной && !!с.ключ)
  function привет(спросит = false) {
    if (включен && !document.hidden) шлю({ type: 'hello', v: 2, pub: свой?.pub || '', ask: спросит })
  }
  function уровенЗвука(анализ) {
    анализ.getByteTimeDomainData(буферУровня)
    let сумма = 0
    for (let и = 0; и < буферУровня.length; и++) {
      const откл = (буферУровня[и] - 128) / 128
      сумма += откл * откл
    }
    return Math.sqrt(сумма / буферУровня.length)
  }
  function настроитПередачу(с) {
    const передатчик = с.pc?.getTransceivers()[0]?.sender
    if (!передатчик) return
    const нужная = дорожка && говорюЕму(с.uid) ? дорожка : null
    if (передатчик.track !== нужная) передатчик.replaceTrack(нужная).catch(() => {})
  }
  function настроитВсех() {
    if (дорожка) дорожка.enabled = микрофон
    for (const с of связи.values()) {
      настроитПередачу(с)
      if (с.звук) с.звук.muted = !слышуЕго(с.uid)
    }
    резерв()
  }
  function закрытСвяз(с) {
    clearTimeout(с.срок)
    if (с.pc) {
      с.pc.onicecandidate = с.pc.ontrack = с.pc.onconnectionstatechange = null
      с.pc.close()
      с.pc = null
    }
    if (с.звук) {
      с.звук.srcObject = null
      с.звук.remove()
      с.звук = null
    }
    с.вход?.disconnect()
    с.вход = с.анализ = null
    с.лед = []
  }
  function убрат(uid) {
    const с = связи.get(uid)
    if (!с) return
    закрытСвяз(с)
    связи.delete(uid)
    for (const [ист, чей] of источники)
      if (чей === uid) {
        ист.stop()
        источники.delete(ист)
      }
    if (режим === uid) режим = 'все'
  }
  function провал(с) {
    if (!связи.has(с.uid)) return
    закрытСвяз(с)
    if (с.ключ && с.отклик && !настройки.безРезерва) с.запасной = true
    else с.повтор = Date.now() + 30000
    настроитВсех()
    обновит()
  }
  function создатСвяз(с) {
    const pc = new RTCPeerConnection({ iceServers: настройки.серверы || СЕРВЕРЫ })
    с.pc = pc
    с.лед = []
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) шлю({ type: 'ice', to: с.uid, c: candidate.toJSON() })
    }
    pc.ontrack = (событие) => {
      const звук = (с.звук ||= document.createElement('audio'))
      const струя = событие.streams[0] || new MediaStream([событие.track])
      звук.autoplay = true
      звук.playsInline = true
      звук.srcObject = струя
      звук.muted = !слышуЕго(с.uid)
      if (!звук.isConnected) док.append(звук)
      звук.play().catch(() => {
        ждутЖеста = true
      })
      try {
        с.вход?.disconnect()
        с.вход = контекст.createMediaStreamSource(струя)
        с.анализ = контекст.createAnalyser()
        с.анализ.fftSize = 256
        с.вход.connect(с.анализ)
      } catch {
        с.анализ = null
      }
    }
    pc.onconnectionstatechange = () => {
      if (с.pc !== pc) return
      if (pc.connectionState === 'connected') {
        clearTimeout(с.срок)
        с.запасной = false
        обновит()
      } else if (pc.connectionState === 'failed') провал(с)
    }
    clearTimeout(с.срок)
    с.срок = setTimeout(() => {
      if (с.pc === pc && pc.connectionState !== 'connected') провал(с)
    }, настройки.ожидание || 15000)
    return pc
  }
  async function начат(с) {
    const pc = создатСвяз(с)
    pc.addTransceiver('audio', { direction: 'sendrecv' })
    настроитПередачу(с)
    try {
      await pc.setLocalDescription(await pc.createOffer())
      if (с.pc === pc) шлю({ type: 'sdp', to: с.uid, d: pc.localDescription.toJSON() })
    } catch {
      провал(с)
    }
  }
  function запис(uid) {
    let с = связи.get(uid)
    if (!с) {
      с = { uid, pub: null, ключ: null, видели: 0, лед: [], последний: -1, дальше: 0, говоритДо: 0 }
      связи.set(uid, с)
    }
    return с
  }
  async function принят(uid, д) {
    if (д.type === 'bye') {
      убрат(uid)
      обновит()
      return
    }
    if (д.type === 'hello') {
      if (д.v !== 2 || typeof д.pub !== 'string') return
      const с = запис(uid)
      if (с.pub !== д.pub) {
        закрытСвяз(с)
        с.pub = д.pub
        с.запасной = false
        с.ключ = null
        if (свой && д.pub.length === 88) {
          const ключ = await свой.peer(д.pub).catch(() => null)
          if (связи.get(uid) === с && с.pub === д.pub) с.ключ = ключ
        }
      }
      с.видели = Date.now()
      if (д.ask && Date.now() - (с.отвечал || 0) > 1200) {
        с.отвечал = Date.now()
        привет()
      }
      обновит()
      return
    }
    if (д.type === 'frame') return кадр(uid, д)
    if (д.to !== моё()) return
    const с = запис(uid)
    с.отклик = true
    if (д.type === 'want') {
      с.просит = Date.now()
      с.видели ||= Date.now()
      обновит()
      return
    }
    if (д.type === 'sdp' && д.d?.type === 'offer') {
      if (uid > моё() || [...связи.values()].filter((в) => в.pc).length >= ПРЕДЕЛ + ЗАПАС) return
      с.видели ||= Date.now()
      закрытСвяз(с)
      const pc = создатСвяз(с)
      await pc.setRemoteDescription(д.d)
      const пара = pc.getTransceivers()[0]
      if (пара) пара.direction = 'sendrecv'
      настроитПередачу(с)
      await pc.setLocalDescription(await pc.createAnswer())
      if (с.pc !== pc) return
      шлю({ type: 'sdp', to: uid, d: pc.localDescription.toJSON() })
      for (const к of с.лед.splice(0)) pc.addIceCandidate(к).catch(() => {})
      return
    }
    if (д.type === 'sdp' && д.d?.type === 'answer') {
      if (с.pc?.signalingState !== 'have-local-offer') return
      await с.pc.setRemoteDescription(д.d)
      for (const к of с.лед.splice(0)) с.pc.addIceCandidate(к).catch(() => {})
      return
    }
    if (д.type === 'ice' && д.c) {
      if (с.pc?.remoteDescription) с.pc.addIceCandidate(д.c).catch(() => {})
      else if (с.лед.length < 40) с.лед.push(д.c)
    }
  }
  async function кадр(uid, д) {
    const с = связи.get(uid)
    if (
      !с?.ключ ||
      !Number.isSafeInteger(д.seq) ||
      д.seq <= с.последний ||
      !['all', 'one'].includes(д.mode) ||
      !контекст ||
      контекст.state !== 'running'
    )
      return
    const байты = await unseal(д, с.ключ, uid, моё())
    if (!байты || байты.length !== 1920 || д.seq <= с.последний || связи.get(uid) !== с || !включен)
      return
    с.последний = д.seq
    с.видели = Date.now()
    с.говоритДо = performance.now() + 700
    if (!слышуЕго(uid)) return
    const сейчас = контекст.currentTime
    if (с.дальше > сейчас + 0.65 || источники.size > 18) return
    const буфер = контекст.createBuffer(1, байты.length, 12000),
      отсчеты = буфер.getChannelData(0)
    for (let и = 0; и < байты.length; и++) {
      const з = (байты[и] - 128) / 127
      отсчеты[и] = (Math.sign(з) * Math.expm1(Math.log(256) * Math.abs(з))) / 255
    }
    const ист = контекст.createBufferSource()
    ист.buffer = буфер
    ист.connect(контекст.destination)
    источники.set(ист, uid)
    ист.onended = () => {
      ист.disconnect()
      источники.delete(ист)
    }
    const когда = с.дальше > сейчас ? с.дальше : сейчас + 0.09
    ист.start(когда)
    с.дальше = когда + буфер.duration
  }
  function резерв() {
    const нужен =
      включен &&
      дорожка &&
      микрофон &&
      [...связи.values()].some((с) => с.запасной && с.ключ && говорюЕму(с.uid))
    if (!нужен) {
      if (узелМик) {
        узелМик.port.onmessage = null
        узелМик.disconnect()
        узелМик = null
      }
      return
    }
    if (узелМик || !контекст?.audioWorklet || !истМик) return
    const метка = эпоха
    модуль ||= контекст.audioWorklet.addModule(настройки.микрофон || PALACE_MIC)
    модуль
      .then(() => {
        if (метка !== эпоха || узелМик || !истМик) return
        узелМик = new AudioWorkletNode(контекст, 'palace-mic', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        })
        узелМик.port.onmessage = async ({ data }) => {
          let сумма = 0
          for (let и = 0; и < data.length; и += 4) сумма += Math.abs(data[и] - 128)
          if (сумма / (data.length / 4) > 20) хвост = 3
          else if (хвост > 0) хвост--
          else return
          if (отправляю) return
          const кому = [...связи.values()]
            .filter((с) => с.запасной && с.ключ && говорюЕму(с.uid))
            .map((с) => [с.uid, с.ключ])
          if (!кому.length) return
          отправляю = true
          try {
            шлю(await seal(data, ++номер, моё(), кому, режим === 'все' ? 'all' : 'one'))
          } catch {
          } finally {
            отправляю = false
          }
        }
        истМик.connect(узелМик)
        узелМик.connect(контекст.destination)
      })
      .catch(() => {
        модуль = null
      })
  }
  function обновит() {
    const люди = участники()
    const я = взятСостояние()?.users.find((ч) => ч.id === взятСостояние().me)
    const сейчас = Date.now()
    for (const [uid, с] of связи)
      if (!включен || !люди.some((ч) => ч.uid === uid) || сейчас - с.видели > 30000) убрат(uid)
    if (включен && я) {
      const свойКлюч = моё()
      const рядом = люди
        .filter((ч) => связи.has(ч.uid))
        .sort(
          (а, б) =>
            Math.hypot(а.x - я.x, а.y - я.y) +
            Math.abs(а.z - я.z) * 3 -
            (Math.hypot(б.x - я.x, б.y - я.y) + Math.abs(б.z - я.z) * 3),
        )
      const желаемые = рядом.slice(0, ПРЕДЕЛ).map((ч) => ч.uid)
      if (режим !== 'все' && связи.has(режим) && !желаемые.includes(режим)) желаемые.push(режим)
      net.закрепит?.(new Set([...желаемые, ...[...связи.values()].filter((с) => с.pc).map((с) => с.uid)]))
      let занято = [...связи.values()].filter((с) => с.pc).length
      for (const с of связи.values()) {
        if (с.pc || с.запасной || сейчас < (с.повтор || 0)) continue
        const хочу = желаемые.includes(с.uid)
        const зовут = сейчас - (с.просит || 0) < 10000
        if (!хочу && !зовут) continue
        if (свойКлюч < с.uid) {
          if (занято < ПРЕДЕЛ + (хочу ? 1 : ЗАПАС)) {
            занято++
            начат(с)
          }
        } else if (хочу && сейчас - (с.звал || 0) > 5000) {
          с.звал = сейчас
          шлю({ type: 'want', to: с.uid })
        }
      }
    }
    рисует()
  }
  function рисует() {
    const люди = участники()
    const миг = performance.now()
    const строки = [...связи.values()]
      .map((с) => ({
        с,
        чел: люди.find((ч) => ч.uid === с.uid),
        говорит: с.говоритДо > миг,
        готов: наСвязи(с),
      }))
      .filter((з) => з.чел)
      .sort(
        (а, б) =>
          Number(б.говорит) - Number(а.говорит) ||
          Number(б.готов) - Number(а.готов) ||
          а.чел.name.localeCompare(б.чел.name, 'ru'),
      )
    const готовых = строки.filter((з) => з.готов).length
    const имяЦели = режим === 'все' ? '' : люди.find((ч) => ч.uid === режим)?.name || 'игрок'
    const говорю = включен && микрофон && дорожка && яГоворюДо > миг
    const подпис = !включен ? 'Голос выкл.' : режим === 'все' ? 'Голос · все' : 'Голос · ' + имяЦели
    if (кнопкаГолос.textContent !== подпис) кнопкаГолос.textContent = подпис
    кнопкаГолос.classList.toggle('talk', !!говорю)
    кнопкаГолос.classList.toggle('off', !включен)
    кнопкаГолос.setAttribute('aria-pressed', String(включен))
    if (голПанел.hidden) return
    const ключ = JSON.stringify([
      включен,
      режим,
      микрофон,
      отказано,
      !!дорожка,
      строки.map((з) => [з.с.uid, з.чел.name, з.говорит, з.готов]),
    ])
    if (ключ === отпечаток) return
    отпечаток = ключ
    голПанел.replaceChildren()
    const верх = эл('div', '', голПанел)
    эл('strong', 'Голос', верх)
    эл('button', '×', верх).onclick = () => {
      голПанел.hidden = true
    }
    эл('button', включен ? 'Выключить голос' : 'Включить голос', голПанел).onclick = () => {
      ручной = true
      if (включен) выключит()
      else включит()
    }
    if (!включен) {
      эл('p', 'Голос выключен. Тебя не слышат, и ты не слышишь других.', голПанел)
      return
    }
    const мик = эл(
      'button',
      !дорожка
        ? отказано
          ? 'Микрофон не разрешён · разрешить'
          : 'Микрофон · подключаем…'
        : микрофон
          ? 'Микрофон · вкл.'
          : 'Микрофон · выкл.',
      голПанел,
    )
    мик.onclick = () => {
      if (!дорожка) взятМикрофон(true)
      else {
        микрофон = !микрофон
        настроитВсех()
        рисует()
      }
    }
    эл('small', 'Кому говорить и кого слушать', голПанел)
    const список = эл('div', '', голПанел)
    список.className = 'voiceList'
    const всем = эл('button', 'Все рядом · ' + готовых + ' на связи', список)
    всем.classList.toggle('chosen', режим === 'все')
    всем.onclick = () => выбрат('все')
    for (const з of строки) {
      const б = эл(
        'button',
        з.чел.name + (з.говорит ? '  ·  говорит' : з.готов ? '' : '  ·  соединяем…'),
        список,
      )
      б.classList.toggle('chosen', режим === з.с.uid)
      б.classList.toggle('speaking', з.говорит)
      б.onclick = () => выбрат(з.с.uid)
    }
    if (!строки.length) эл('p', 'Рядом пока никого с включённым голосом.', голПанел)
  }
  function выбрат(цель) {
    режим = цель === 'все' || связи.has(цель) ? цель : 'все'
    настроитВсех()
    отпечаток = ''
    обновит()
    голПанел.hidden = true
    const имя = участники().find((ч) => ч.uid === режим)?.name
    отчет(режим === 'все' ? 'Говоришь со всеми рядом' : 'Говоришь только с · ' + (имя || 'игроком'), 2200)
  }
  async function взятМикрофон(спросит) {
    if (дорожка || !navigator.mediaDevices?.getUserMedia) return
    const метка = эпоха
    try {
      const вход = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      if (метка !== эпоха || !включен) {
        вход.getTracks().forEach((т) => т.stop())
        return
      }
      поток = вход
      дорожка = вход.getAudioTracks()[0]
      отказано = false
      дорожка.onended = () => {
        if (поток === вход) {
          поток = дорожка = null
          настроитВсех()
          рисует()
        }
      }
      try {
        истМик = контекст.createMediaStreamSource(вход)
        анализМик = контекст.createAnalyser()
        анализМик.fftSize = 256
        истМик.connect(анализМик)
      } catch {
        анализМик = null
      }
      настроитВсех()
    } catch {
      отказано = true
      if (спросит) отчет('Разреши микрофон в настройках браузера', 4000)
      else отчет('Микрофон не разрешён · ты слышишь других', 4000)
    }
    отпечаток = ''
    рисует()
  }
  async function включит() {
    if (включен || !net.online) return
    const метка = ++эпоха
    включен = true
    отпечаток = ''
    рисует()
    try {
      await проснутся()
    } catch {}
    if (!свой)
      try {
        свой = await identity()
      } catch {
        свой = null
      }
    if (метка !== эпоха) return
    привет(true)
    await взятМикрофон(false)
    if (метка !== эпоха) return
    привет(true)
    обновит()
  }
  function выключит() {
    ++эпоха
    if (включен) шлю({ type: 'bye' })
    включен = false
    for (const uid of [...связи.keys()]) убрат(uid)
    поток?.getTracks().forEach((т) => т.stop())
    поток = дорожка = null
    истМик?.disconnect()
    истМик = анализМик = null
    резерв()
    режим = 'все'
    net.закрепит?.(new Set())
    отпечаток = ''
    рисует()
  }
  for (const ид of ['enter', 'short'])
    document.getElementById(ид)?.addEventListener('click', () => {
      играет = true
      запуститМузыку()
      if (!ручной && !включен && !настройки.безАвто) включит()
    })
  document.addEventListener(
    'pointerdown',
    () => {
      if (
        !док.hidden &&
        (!играет || контекст?.state !== 'running' || (!музыка && музыкален && !загрузка))
      ) {
        играет = true
        запуститМузыку()
      }
      if (включен) проснутся().catch(() => {})
      if (ждутЖеста) {
        ждутЖеста = false
        for (const с of связи.values()) с.звук?.play().catch(() => {})
      }
    },
    true,
  )
  кнопкаЗвук.onclick = () => {
    голПанел.hidden = true
    музПанел.hidden = !музПанел.hidden
  }
  закрытМуз.onclick = () => {
    музПанел.hidden = true
  }
  кнопкаГолос.onclick = () => {
    музПанел.hidden = true
    голПанел.hidden = !голПанел.hidden
    отпечаток = ''
    обновит()
  }
  net.voiceReady = () => привет(true)
  net.onVoice = (uid, данные) => {
    if (!включен || !данные || uid === моё()) return
    if (!участники().some((ч) => ч.uid === uid)) return
    принят(uid, данные).catch(() => {})
  }
  window.addEventListener('pagehide', () => {
    if (включен) шлю({ type: 'bye' })
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      for (const ист of источники.keys()) ист.stop()
      источники.clear()
      if (!включен) контекст?.suspend().catch(() => {})
    } else {
      if (включен || (музыкален && играет)) проснутся().catch(() => {})
      привет(true)
      запуститМузыку()
    }
    микс()
  })
  setInterval(() => {
    if (!включен) return
    const миг = performance.now()
    let ктоТо = ''
    if (анализМик && микрофон && уровенЗвука(анализМик) > 0.02) яГоворюДо = миг + 500
    for (const с of связи.values()) {
      if (с.анализ && с.pc?.connectionState === 'connected' && уровенЗвука(с.анализ) > 0.015)
        с.говоритДо = миг + 700
      if (с.говоритДо > миг && слышуЕго(с.uid))
        ктоТо ||= участники().find((ч) => ч.uid === с.uid)?.name || ''
    }
    if (ктоТо) {
      тишеДо = миг + 900
      микс()
      setTimeout(микс, 950)
      if (голПанел.hidden) отчет('Говорит · ' + ктоТо, 900)
    }
    рисует()
  }, 180)
  setInterval(() => {
    if (!включен) return
    привет()
    обновит()
  }, 9000)
  setInterval(() => {
    if (включен) обновит()
  }, 1500)
  return {
    update: () => {
      if (включен || !голПанел.hidden) обновит()
    },
    friend: async (uid) => {
      ручной = true
      await включит()
      голПанел.hidden = false
      if (включен && связи.has(uid)) выбрат(uid)
      else {
        отпечаток = ''
        обновит()
      }
    },
    включит,
    выключит,
    выбрат,
    состояние: () => ({
      включен,
      режим,
      микрофон: !!дорожка && микрофон,
      связи: [...связи.values()].map((с) => ({
        uid: с.uid,
        связ: с.pc?.connectionState || (с.запасной ? 'резерв' : 'нет'),
        запасной: !!с.запасной,
        говорит: с.говоритДо > performance.now(),
        pc: с.pc,
      })),
    }),
  }
}
