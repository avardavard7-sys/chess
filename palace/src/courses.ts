// Соответствие тем Lichess (файлы public/puzzles/{theme}.json) курсам веба
// (lib/puzzles.ts → ALL_COURSES). learn_progress.course_id на вебе = id курса,
// поэтому прогресс мобилки пишется под тем же id — веб и телефон видят одно и то же.
export type CourseSection = 'tactics' | 'openings' | 'endgame' | 'beginner'

export interface CourseMeta {
  courseId: string
  section: CourseSection
  difficulty: 'easy' | 'medium' | 'hard'
}

// Витрина курсов — тексты веба (lib/puzzles.ts → ALL_COURSES) слово в слово.
export interface CourseCard {
  courseId: string
  theme: string // файл задач public/puzzles/{theme}.json
  title: string
  description: string
  icon: string
  section: CourseSection
  difficulty: 'easy' | 'medium' | 'hard'
  puzzleCount: number
}

export const COURSES: CourseCard[] = [
  {
    courseId: 'mate-in-1',
    theme: 'mateIn1',
    title: 'Мат в 1 ход',
    description: 'Поставьте мат одним ходом',
    icon: '👑',
    section: 'tactics',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'mate-in-2',
    theme: 'mateIn2',
    title: 'Мат в 2 хода',
    description: 'Найдите мат в два хода',
    icon: '🏆',
    section: 'tactics',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'back-rank',
    theme: 'backRankMate',
    title: 'Мат на последней горизонтали',
    description: 'Классический мат по 1/8 линии',
    icon: '💀',
    section: 'tactics',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'forks',
    theme: 'fork',
    title: 'Двойные удары и вилки',
    description: 'Атакуйте две фигуры одновременно',
    icon: '⚔️',
    section: 'tactics',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'pins',
    theme: 'pin',
    title: 'Связка',
    description: 'Ограничьте фигуры связкой',
    icon: '📌',
    section: 'tactics',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'skewer',
    theme: 'skewer',
    title: 'Сквозной удар',
    description: 'Атакуйте фигуру за другой',
    icon: '🗡️',
    section: 'tactics',
    difficulty: 'hard',
    puzzleCount: 1000,
  },
  {
    courseId: 'discovered',
    theme: 'discoveredAttack',
    title: 'Открытое нападение',
    description: 'Откройте линию атаки',
    icon: '💥',
    section: 'tactics',
    difficulty: 'hard',
    puzzleCount: 1000,
  },
  {
    courseId: 'deflection',
    theme: 'deflection',
    title: 'Отвлечение',
    description: 'Отвлеките защитника',
    icon: '🎯',
    section: 'tactics',
    difficulty: 'hard',
    puzzleCount: 1000,
  },
  {
    courseId: 'sacrifice',
    theme: 'sacrifice',
    title: 'Жертва',
    description: 'Отдайте фигуру ради атаки',
    icon: '💎',
    section: 'tactics',
    difficulty: 'hard',
    puzzleCount: 1000,
  },
  {
    courseId: 'kingside',
    theme: 'kingsideAttack',
    title: 'Атака на короля',
    description: 'Штурм королевского фланга',
    icon: '🔥',
    section: 'tactics',
    difficulty: 'hard',
    puzzleCount: 1000,
  },
  {
    courseId: 'opening-traps',
    theme: 'opening',
    title: 'Дебютные ловушки',
    description: 'Тактика в начале партии',
    icon: '🪤',
    section: 'openings',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'advantage',
    theme: 'advantage',
    title: 'Захват преимущества',
    description: 'Найдите решающий ход',
    icon: '📈',
    section: 'openings',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'attacking-f7',
    theme: 'attackingF2F7',
    title: 'Атака на f7/f2',
    description: 'Классическая атака на слабый пункт',
    icon: '🎯',
    section: 'openings',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'endgame-basic',
    theme: 'endgame',
    title: 'Основы эндшпиля',
    description: 'Базовые эндшпильные приёмы',
    icon: '♔',
    section: 'endgame',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'pawn-endgame',
    theme: 'pawnEndgame',
    title: 'Пешечный эндшпиль',
    description: 'Оппозиция и проходные пешки',
    icon: '♟',
    section: 'endgame',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'rook-endgame',
    theme: 'rookEndgame',
    title: 'Ладейный эндшпиль',
    description: 'Самый частый тип эндшпиля',
    icon: '♜',
    section: 'endgame',
    difficulty: 'hard',
    puzzleCount: 1000,
  },
  {
    courseId: 'queen-endgame',
    theme: 'queenEndgame',
    title: 'Ферзевый эндшпиль',
    description: 'Техника игры с ферзём',
    icon: '♛',
    section: 'endgame',
    difficulty: 'medium',
    puzzleCount: 1000,
  },
  {
    courseId: 'one-move',
    theme: 'oneMove',
    title: 'Задачи в 1 ход',
    description: 'Найдите лучший ход',
    icon: '🌱',
    section: 'beginner',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'short-puzzles',
    theme: 'short',
    title: 'Короткие задачи',
    description: 'Решите в 2-3 хода',
    icon: '⚡',
    section: 'beginner',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'hanging-piece',
    theme: 'hangingPiece',
    title: 'Незащищённая фигура',
    description: 'Заберите фигуру без защиты',
    icon: '🎁',
    section: 'beginner',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
  {
    courseId: 'trapped-piece',
    theme: 'trappedPiece',
    title: 'Пойманная фигура',
    description: 'Поймайте фигуру в ловушку',
    icon: '🪤',
    section: 'beginner',
    difficulty: 'easy',
    puzzleCount: 1000,
  },
]

export const COURSE_SECTIONS: { id: CourseSection; label: string; labelKk: string; icon: string }[] = [
  { id: 'tactics', label: 'Тактика', labelKk: 'Тактика', icon: '⚔️' },
  { id: 'openings', label: 'Дебюты', labelKk: 'Дебюттер', icon: '📖' },
  { id: 'endgame', label: 'Эндшпиль', labelKk: 'Эндшпиль', icon: '♔' },
  { id: 'beginner', label: 'Для начинающих', labelKk: 'Бастаушыларға', icon: '🌱' },
]

export const THEME_TO_COURSE: Record<string, CourseMeta> = {
  mateIn1: { courseId: 'mate-in-1', section: 'tactics', difficulty: 'easy' },
  mateIn2: { courseId: 'mate-in-2', section: 'tactics', difficulty: 'medium' },
  backRankMate: { courseId: 'back-rank', section: 'tactics', difficulty: 'easy' },
  fork: { courseId: 'forks', section: 'tactics', difficulty: 'medium' },
  pin: { courseId: 'pins', section: 'tactics', difficulty: 'medium' },
  skewer: { courseId: 'skewer', section: 'tactics', difficulty: 'hard' },
  discoveredAttack: { courseId: 'discovered', section: 'tactics', difficulty: 'hard' },
  deflection: { courseId: 'deflection', section: 'tactics', difficulty: 'hard' },
  sacrifice: { courseId: 'sacrifice', section: 'tactics', difficulty: 'hard' },
  kingsideAttack: { courseId: 'kingside', section: 'tactics', difficulty: 'hard' },
  opening: { courseId: 'opening-traps', section: 'openings', difficulty: 'easy' },
  advantage: { courseId: 'advantage', section: 'openings', difficulty: 'medium' },
  attackingF2F7: { courseId: 'attacking-f7', section: 'openings', difficulty: 'medium' },
  endgame: { courseId: 'endgame-basic', section: 'endgame', difficulty: 'easy' },
  pawnEndgame: { courseId: 'pawn-endgame', section: 'endgame', difficulty: 'medium' },
  rookEndgame: { courseId: 'rook-endgame', section: 'endgame', difficulty: 'hard' },
  queenEndgame: { courseId: 'queen-endgame', section: 'endgame', difficulty: 'medium' },
  oneMove: { courseId: 'one-move', section: 'beginner', difficulty: 'easy' },
  short: { courseId: 'short-puzzles', section: 'beginner', difficulty: 'easy' },
  hangingPiece: { courseId: 'hanging-piece', section: 'beginner', difficulty: 'easy' },
  trappedPiece: { courseId: 'trapped-piece', section: 'beginner', difficulty: 'easy' },
}

export function courseIdForTheme(theme: string): string {
  return THEME_TO_COURSE[theme]?.courseId ?? theme
}
