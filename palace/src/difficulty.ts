type DictKey = string

export type LevelKey = 'kids' | 'beginner' | 'medium' | 'hard' | 'expert'

export interface LevelConfig {
  key: LevelKey
  labelKey: DictKey
  subKey: DictKey
  emoji: string
  elo: number
  // онлайн: параметры для Stockfish 18 через chess-api
  online: { depth: number; thinkMs: number } | null
  // офлайн: уровень js-chess-engine (0..3)
  offlineLevel: number
}

export const LEVELS: LevelConfig[] = [
  {
    key: 'kids',
    labelKey: 'level_kids',
    subKey: 'kids_sub',
    emoji: '🧒',
    elo: 200,
    online: null,
    offlineLevel: 0,
  },
  {
    key: 'beginner',
    labelKey: 'level_beginner',
    subKey: 'beginner_sub',
    emoji: '🌱',
    elo: 600,
    online: null,
    offlineLevel: 1,
  },
  {
    key: 'medium',
    labelKey: 'level_medium',
    subKey: 'medium_sub',
    emoji: '⚔️',
    elo: 1300,
    online: { depth: 6, thinkMs: 40 },
    offlineLevel: 2,
  },
  {
    key: 'hard',
    labelKey: 'level_hard',
    subKey: 'hard_sub',
    emoji: '🔥',
    elo: 2100,
    online: { depth: 12, thinkMs: 80 },
    offlineLevel: 3,
  },
  {
    key: 'expert',
    labelKey: 'level_expert',
    subKey: 'expert_sub',
    emoji: '👑',
    elo: 2500,
    online: { depth: 18, thinkMs: 100 },
    offlineLevel: 3,
  },
]

export const getLevel = (key: string): LevelConfig => LEVELS.find((l) => l.key === key) ?? LEVELS[2]
