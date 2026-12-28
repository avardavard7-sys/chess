import { Chess } from 'chess.js'
// Main-thread fallback uses chess.js 1.4.0 internal 0x88 move generation on a private board.
const val = { p: 100, n: 320, b: 334, r: 505, q: 930, k: 0 },
  file = 'abcdefgh'
const sq = (i) => file[i & 7] + (8 - (i >> 4)),
  uci = (m) => sq(m.from) + sq(m.to) + (m.promotion || '')
function position(g) {
  let total = 0
  for (let i = 0; i < 120; i++) {
    if (i & 8) {
      i += 7
      continue
    }
    let p = g._board[i]
    if (!p) continue
    let f = i & 7,
      r = p.color === 'w' ? 7 - (i >> 4) : i >> 4,
      t = p.type
    let center = 7 - Math.abs(f - 3.5) - Math.abs(r - 3.5),
      n = val[t]
    if (t === 'p') {
      n += r > 3 ? (r - 3) * 13 : 0
      if (f === 3 || f === 4) n += [0, 0, 18, 43, 42, 18, 10, 0][r]
      if (f === 5 && r >= 2 && g._board[p.color === 'w' ? 116 : 4]?.type === 'k') n -= r === 2 ? 44 : 24
      if (f === 6 && r > 2) n -= 17
    } else if (t === 'n') n += center * 7 - (r === 0 ? 5 : 0)
    else if (t === 'b') n += center * 3 + (r > 0 ? 9 : 0)
    else if (t === 'q') n += r > 1 ? -7 : 0
    else if (t === 'k') n += r === 0 && (f === 6 || f === 2) ? 35 : -r * 6
    total += p.color === 'w' ? n : -n
  }
  return g.turn() === 'w' ? total : -total
}
function priority(m) {
  return (m.promotion ? 10000 : 0) + (m.captured ? 10 * val[m.captured] - val[m.piece] : 0)
}
export function light(fen) {
  let g = new Chess(fen),
    nodes = 0
  function search(depth, alpha, beta, ply) {
    let check = g.isCheck(),
      moves = g._moves()
    if (!moves.length) return { score: check ? -3000 + ply : 0, line: [] }
    let best = -Infinity,
      line = []
    if (depth < 1) {
      best = position(g)
      if (depth <= -2 || nodes > 4300) return { score: best, line }
      if (!check) {
        if (best >= beta) return { score: best, line }
        alpha = Math.max(alpha, best)
        moves = moves.filter((m) => m.captured || m.promotion)
      } else best = -Infinity
    }
    moves.sort((a, b) => priority(b) - priority(a))
    for (let m of moves) {
      nodes++
      g._makeMove(m)
      let child = search(depth - 1, -beta, -alpha, ply + 1)
      g._undoMove()
      if (-child.score > best) {
        best = -child.score
        line = [uci(m), ...child.line]
      }
      alpha = Math.max(alpha, best)
      if (alpha >= beta) break
    }
    return { score: best, line }
  }
  let result = search(2, -Infinity, Infinity, 0)
  return { ...result, best: result.line[0], mode: 'Локальный расчёт' }
}
export function makeAnalyst(js, wasm) {
  let agent,
    ready,
    queue = Promise.resolve(),
    blockedUntil = 0,
    urls = []
  function dispose() {
    agent?.terminate()
    agent = null
    ready = false
    for (let url of urls) URL.revokeObjectURL(url)
    urls = []
    blockedUntil = Date.now() + 30000
  }
  function blob(bytes, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type }))
    urls.push(url)
    return url
  }
  function query(fen) {
    return new Promise((resolve, reject) => {
      if (Date.now() < blockedUntil) return reject(Error('cooldown'))
      let timer,
        settled = false
      function fail(e) {
        e?.preventDefault?.()
        if (settled) return
        settled = true
        clearTimeout(timer)
        dispose()
        reject(Error('engine'))
      }
      try {
        if (!agent) {
          if (!globalThis.WebAssembly || !globalThis.Worker) return fail()
          if (!wasm) {
            agent = new Worker(
              '/stockfish/sf18.js#' +
                encodeURIComponent(new URL('/stockfish/sf18.wasm', location.href).href),
            )
          } else {
            const data = atob(wasm),
              bytes = new Uint8Array(data.length)
            for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
            const moduleURL = blob(bytes, 'application/wasm')
            agent = new Worker(blob(js, 'application/javascript') + '#' + encodeURIComponent(moduleURL))
          }
        }
        let score = null,
          line = [],
          started = false
        function run() {
          if (started) return
          clearTimeout(timer)
          timer = setTimeout(fail, 2400)
          ready = started = true
          agent.postMessage('position fen ' + fen)
          agent.postMessage('go depth 10 movetime 380')
        }
        agent.onerror = agent.onmessageerror = fail
        agent.onmessage = (ev) => {
          if (settled) return
          try {
            for (let t of String(ev.data).trim().split(/\r?\n/)) {
              if (t === 'uciok') {
                agent.postMessage('setoption name Hash value 8')
                agent.postMessage('isready')
              }
              if (t === 'readyok') run()
              if (!started) continue
              const m = t.match(/score (cp|mate) (-?\d+)/)
              if (m) {
                score = m[1] === 'cp' ? Number(m[2]) : Number(m[2]) > 0 ? 3000 : -3000
                line = t.split(' pv ')[1]?.trim().split(' ') || []
              }
              if (t.startsWith('bestmove ')) {
                const best = t.split(/\s+/)[1]
                if (score === null || !best || best.length < 4) return fail()
                new Chess(fen).move(best)
                settled = true
                clearTimeout(timer)
                agent.onmessage = null
                resolve({ best, score, line: line[0] === best ? line : [best], mode: 'Stockfish 18' })
                return
              }
            }
          } catch {
            fail()
          }
        }
        if (ready) run()
        else {
          timer = setTimeout(fail, 3400)
          agent.postMessage('uci')
        }
      } catch {
        fail()
      }
    })
  }
  return (fen) => {
    const request = async () => {
      try {
        return await query(fen)
      } catch {
        return light(fen)
      }
    }
    let job = queue.then(request, request)
    queue = job.catch(() => {})
    return job
  }
}
