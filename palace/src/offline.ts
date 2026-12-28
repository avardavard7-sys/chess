import { Game } from 'js-chess-engine'

// Встроенный офлайн-движок (js-chess-engine, уровни 0-3).
// Уровень 4 намеренно не используем: на слабых телефонах может думать десятки секунд.
export async function getOfflineMove(
  fen: string,
  level: number,
): Promise<{ from: string; to: string; promotion: string } | null> {
  return new Promise((resolve) => {
    // отдаём кадр UI перед синхронным расчётом
    setTimeout(() => {
      try {
        const game = new Game(fen)
        const played = game.aiMove(Math.max(0, Math.min(3, level)))
        const entries = Object.entries(played || {})
        if (!entries.length) return resolve(null)
        const [fromRaw, toRaw] = entries[0]
        const from = String(fromRaw).toLowerCase()
        const to = String(toRaw).toLowerCase()
        if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) return resolve(null)
        resolve({ from, to, promotion: 'q' })
      } catch {
        resolve(null)
      }
    }, 30)
  })
}
