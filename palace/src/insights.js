import { Chess } from 'chess.js'
const names = { p: 'пешка', k: 'король', q: 'ферзь', r: 'ладья', b: 'слон', n: 'конь' }
const target = { p: 'пешку', k: 'короля', q: 'ферзя', r: 'ладью', b: 'слона', n: 'коня' }
const instr = { p: 'пешкой', k: 'королём', q: 'ферзём', r: 'ладьёй', b: 'слоном', n: 'конём' }
const value = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 20 }
const middles = ['d4', 'e4', 'd5', 'e5']
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const enemy = (c) => (c === 'w' ? 'b' : 'w')
function castle(m) {
  return m.san.startsWith('O-O-O')
    ? 'длинная рокировка'
    : m.san.startsWith('O-O')
      ? 'короткая рокировка'
      : ''
}
export function suggest(m) {
  return castle(m)
    ? 'сделать ' + (m.san.startsWith('O-O-O') ? 'длинную' : 'короткую') + ' рокировку'
    : 'пойти ' +
        instr[m.piece] +
        ' с ' +
        m.from +
        ' на ' +
        m.to +
        (m.promotion ? ' и превратить пешку в ' + target[m.promotion] : '')
}
export function describe(m) {
  return (
    castle(m) ||
    names[m.piece] +
      ' с ' +
      m.from +
      ' на ' +
      m.to +
      (m.promotion ? ', превращение в ' + target[m.promotion] : '')
  )
}
export function reason(fen, m) {
  const g = new Chess(fen),
    color = m.color,
    other = enemy(color),
    wasCheck = g.inCheck()
  g.move(m.lan)
  if (g.isCheckmate()) return 'Это мат. У короля нет защиты от шаха.'
  if (g.isStalemate()) return 'На доске пат. У соперника нет ходов, и его король не под шахом.'
  if (castle(m)) return 'Король уходит из центра, а ладья выходит ближе к центру.'
  if (m.promotion)
    return 'Пешка доходит до последней горизонтали и превращается в ' + target[m.promotion] + '.'
  if (m.captured) return 'Здесь можно взять ' + target[m.captured] + (g.inCheck() ? ' с шахом.' : '.')
  if (wasCheck)
    return m.piece === 'k' ? 'Король уходит из-под шаха.' : 'Так ты закрываешь короля от шаха.'
  if (g.inCheck()) return 'Сопернику придётся защищаться от шаха.'
  const attacks = (s) => g.attackers(s, color).includes(m.to)
  const hits = g
    .board()
    .flat()
    .filter((p) => p && p.color === other && value[p.type] > value[m.piece] && attacks(p.square))
  if (hits.length >= 2)
    return 'Вилка! Под ударом сразу две фигуры на ' + hits[0].square + ' и ' + hits[1].square + '.'
  if (hits.length) return 'Так ты нападаешь на ' + target[hits[0].type] + ' на ' + hits[0].square + '.'
  const center = middles.filter(attacks)
  if (middles.includes(m.to)) {
    let home = color === 'w' ? '1' : '8',
      file = m.from[0] === 'e' ? 'f' : 'c'
    if (
      m.piece === 'p' &&
      g.get(file + home)?.type === 'b' &&
      g.attackers(m.from, color).includes(file + home)
    )
      return 'Пешка занимает центр и открывает диагональ слону с ' + file + home + '.'
    return (
      'Так ты занимаешь центр' +
      (center.length ? ' и берёшь под контроль ' + center.join(' и ') : '') +
      '.'
    )
  }
  if (['b', 'n'].includes(m.piece) && m.from[1] === (color === 'w' ? '1' : '8'))
    return (
      'Так ты выводишь ' +
      target[m.piece] +
      ' в игру' +
      (center.length ? ' и контролируешь ' + center.join(' и ') : '') +
      '.'
    )
  if (center.length) return 'Отсюда ' + names[m.piece] + ' контролирует ' + center.join(' и ') + '.'
  const protectedPiece = g
    .board()
    .flat()
    .find(
      (p) =>
        p && p.color === color && p.type !== 'k' && attacks(p.square) && g.isAttacked(p.square, other),
    )
  if (protectedPiece)
    return 'Отсюда ты защищаешь ' + target[protectedPiece.type] + ' на ' + protectedPiece.square + '.'
  if (!g.isAttacked(m.to, other)) return 'Поле ' + m.to + ' сейчас не атаковано соперником.'
  return 'На поле ' + m.to + ' есть нападение. Проверь возможный размен.'
}
export function risk(before, played, after, reply) {
  if (!reply) return ''
  const a = new Chess(before),
    b = new Chess(after)
  if (reply.san.endsWith('#'))
    return (
      'Чёрные могут поставить мат за один ход, если ' + suggest(reply).replace('пойти ', 'пойдут ') + '.'
    )
  if (reply.captured) {
    let victim = reply.isEnPassant() ? played.to : reply.to
    if (!b.isAttacked(victim, 'w'))
      return (
        'Чёрные могут забрать ' +
        target[reply.captured] +
        ' на ' +
        victim +
        ' ' +
        instr[reply.piece] +
        '. Поле не защищено.'
      )
    return (
      'Чёрные могут взять ' + target[reply.captured] + ' на ' + victim + ' ' + instr[reply.piece] + '.'
    )
  }
  if (reply.san.endsWith('+'))
    return 'Теперь чёрные могут дать шах ' + instr[reply.piece] + ' с поля ' + reply.to + '.'
  if (played.lan === 'f2f3' && b.get('g1')?.type === 'n' && b.get('e1')?.type === 'k')
    return 'Пешка заняла поле f3, куда мог выйти конь с g1. Диагональ к королю через f2 ослаблена.'
  if (played.from === 'f2' && b.get('e1')?.type === 'k')
    return 'После ухода пешки поле f2 открыто на диагонали к королю.'
  let exposed = b
    .board()
    .flat()
    .find(
      (p) =>
        p?.color === 'w' &&
        p.type !== 'k' &&
        b.isAttacked(p.square, 'b') &&
        !b.isAttacked(p.square, 'w') &&
        (p.square === played.to || a.isAttacked(p.square, 'w')),
    )
  if (exposed) return cap(names[exposed.type]) + ' на ' + exposed.square + ' под ударом и без защиты.'
  b.move(reply.lan)
  const hit = b
    .board()
    .flat()
    .find(
      (p) =>
        p?.color === 'w' &&
        value[p.type] > value[reply.piece] &&
        b.attackers(p.square, 'b').includes(reply.to),
    )
  if (hit)
    return (
      'После ' +
      reply.from +
      '–' +
      reply.to +
      ' чёрные нападают на ' +
      target[hit.type] +
      ' на ' +
      hit.square +
      '.'
    )
  if (middles.includes(reply.to))
    return 'Соперник может занять центр ходом ' + reply.from + '–' + reply.to + '.'
  return 'Соперник может ответить ' + instr[reply.piece] + ' с ' + reply.from + ' на ' + reply.to + '.'
}
export function say(text) {
  return text
    .replace(
      /([a-h])([1-8])/g,
      (_, f, r) =>
        ['а', 'бэ', 'цэ', 'дэ', 'е', 'эф', 'жэ', 'аш'][f.charCodeAt(0) - 97] +
        ' ' +
        ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь'][r],
    )
    .replace(/–/g, ' на ')
}
