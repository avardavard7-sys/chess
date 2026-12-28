// Тренеры Алия и Павел — порт app/train/page.tsx веба. Тексты реплик и пороги
// (0.3 / 1.0 / 3.0 пешки) — слово в слово. Отличие от веба: «потеря» хода
// считается честно — оценка Stockfish 18 до и после хода, а не приблизительной
// формулой от оценки лучшего хода.
export type CoachStyle = 'friendly' | 'serious'

export interface Coach {
  id: 'aliya' | 'pavel'
  name: string
  avatar: string
  description: string
  style: CoachStyle
}

export const COACHES: Coach[] = [
  {
    id: 'aliya',
    name: 'Алия',
    avatar: '👩‍🏫',
    description: 'Мягко подскажу и помогу найти лучший ход. Идеально для начинающих!',
    style: 'friendly',
  },
  {
    id: 'pavel',
    name: 'Павел',
    avatar: '👨‍💼',
    description: 'Покажу как играют профессионалы. Разберём каждый ход вместе!',
    style: 'serious',
  },
]

export type MsgType = 'good' | 'warning' | 'error' | 'info'

export function getTrainerComment(
  san: string,
  bestSan: string,
  evalDiff: number,
  style: CoachStyle,
  isBest: boolean,
  rnd: () => number = Math.random,
): string {
  const pick = (a: string[]) => a[Math.floor(rnd() * a.length)]
  if (isBest) {
    if (style === 'friendly') {
      return pick([
        `Отличный ход ${san}! Именно так бы сыграл движок! 🎯`,
        `Молодец! ${san} — лучший ход в позиции! 👏`,
        `Прекрасно! ${san} контролирует ключевые поля! ⭐`,
        `${san} — точно! Ты играешь всё лучше! 💪`,
      ])
    }
    return pick([
      `${san} — точный ход. Позиция стабильна.`,
      `Верно. ${san} — объективно лучшее продолжение.`,
      `${san} — правильное решение. Хороший расчёт.`,
    ])
  }
  const drop = Math.abs(evalDiff) / 100
  if (drop < 0.3) {
    return style === 'friendly'
      ? `${san} — неплохо! Но ${bestSan} было чуть точнее. Разница небольшая 😊`
      : `${san} — приемлемо. ${bestSan} точнее на ~${drop.toFixed(1)} пешки.`
  }
  if (drop < 1.0) {
    return style === 'friendly'
      ? `${san} — небольшая неточность. Попробуй ${bestSan} — ${drop < 0.5 ? 'контролирует центр лучше' : 'даёт инициативу'}! Хочешь вернуть ход? 🤔`
      : `Неточность. ${bestSan} сохраняло преимущество ~${drop.toFixed(1)} пешки. ${san} ослабляет позицию.`
  }
  if (drop < 3.0) {
    return style === 'friendly'
      ? `Ой! ${san} — ошибка. ${bestSan} было намного лучше — ты ${drop > 1.5 ? 'теряешь фигуру' : 'упускаешь инициативу'}. Давай назад! 😅`
      : `Ошибка. ${san} теряет ${drop.toFixed(1)} пешки. Правильно ${bestSan}. Пересмотрите расчёт.`
  }
  return style === 'friendly'
    ? `Ай! ${san} — серьёзный зевок! ${bestSan} спасало позицию. Не расстраивайся, давай вернём ход! 💪`
    : `Грубая ошибка. ${san} проигрывает ${drop.toFixed(1)} пешки. Единственный ход — ${bestSan}.`
}

export function hintExplanation(
  san: string,
  style: CoachStyle,
  rnd: () => number = Math.random,
): string {
  const a =
    style === 'friendly'
      ? [
          `Попробуй ${san}! Это сейчас самый сильный ход 💡`,
          `${san} — вот что бы сыграл движок! Попробуй! 🎯`,
        ]
      : [
          `Рекомендую ${san}. Объективно лучшее продолжение.`,
          `${san} — точный ход. Сохраняет инициативу.`,
        ]
  return a[Math.floor(rnd() * a.length)]
}

const CLAMP = 3000 // мат и около-матовые оценки не раздувают «потерю»

/**
 * Потеря хода в сантипешках. before — оценка до хода за ходящего (игрока),
 * after — оценка после хода за ходящего (соперника). Игроку после хода = -after.
 */
export function moveLoss(beforeCp: number, afterCpForOpponent: number): number {
  const b = Math.max(-CLAMP, Math.min(CLAMP, beforeCp))
  const a = Math.max(-CLAMP, Math.min(CLAMP, -afterCpForOpponent))
  return Math.max(0, b - a)
}

export function classifyLoss(lossCp: number, playedBest: boolean): { isBest: boolean; type: MsgType } {
  const isBest = playedBest || lossCp <= 10
  if (isBest) return { isBest, type: 'good' }
  return { isBest, type: lossCp < 100 ? 'warning' : 'error' }
}

export function accuracyPct(good: number, total: number): number {
  return total > 0 ? Math.round((good / total) * 100) : 0
}
