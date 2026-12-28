// Темы доски — все 11 с веба (lib/boardThemes.ts) + «Зелёная» по умолчанию.
// Казахские орнаменты (Шаңырақ, Сырмақ, Көк Ту) — те же SVG-узоры, что на вебе,
// рисуются поверх клетки.
export interface BoardTheme {
  id: string
  name: string
  light: string
  dark: string
  ornament?: { light: string; dark: string }
}

const shanyrakSvg = (c: string, o: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="14" fill="none" stroke="${c}" stroke-width="1" opacity="${o}"/><circle cx="30" cy="30" r="6" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o}"/><line x1="30" y1="16" x2="30" y2="2" stroke="${c}" stroke-width="0.7" opacity="${o * 0.6}"/><line x1="30" y1="44" x2="30" y2="58" stroke="${c}" stroke-width="0.7" opacity="${o * 0.6}"/><line x1="16" y1="30" x2="2" y2="30" stroke="${c}" stroke-width="0.7" opacity="${o * 0.6}"/><line x1="44" y1="30" x2="58" y2="30" stroke="${c}" stroke-width="0.7" opacity="${o * 0.6}"/><line x1="20" y1="20" x2="8" y2="8" stroke="${c}" stroke-width="0.5" opacity="${o * 0.4}"/><line x1="40" y1="20" x2="52" y2="8" stroke="${c}" stroke-width="0.5" opacity="${o * 0.4}"/><line x1="20" y1="40" x2="8" y2="52" stroke="${c}" stroke-width="0.5" opacity="${o * 0.4}"/><line x1="40" y1="40" x2="52" y2="52" stroke="${c}" stroke-width="0.5" opacity="${o * 0.4}"/><path d="M23,23 Q30,18 37,23 Q42,30 37,37 Q30,42 23,37 Q18,30 23,23Z" fill="none" stroke="${c}" stroke-width="0.6" opacity="${o * 0.5}"/></svg>`
const syrmakSvg = (c: string, o: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><path d="M25,5 C32,14 38,14 45,5" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o}" stroke-linecap="round"/><path d="M5,25 C14,18 14,12 5,5" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o}" stroke-linecap="round"/><path d="M25,45 C18,36 12,36 5,45" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o}" stroke-linecap="round"/><path d="M45,25 C36,32 36,38 45,45" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o}" stroke-linecap="round"/><circle cx="25" cy="25" r="3.5" fill="${c}" opacity="${o * 0.25}"/><path d="M17,17 Q25,12 33,17 Q38,25 33,33 Q25,38 17,33 Q12,25 17,17Z" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o * 0.5}"/></svg>`
const koktuSvg = (c: string, o: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><path d="M28,6 C33,16 38,16 44,10 C38,20 42,26 50,28 C42,30 38,36 44,46 C38,40 33,40 28,50 C23,40 18,40 12,46 C18,36 14,30 6,28 C14,26 18,20 12,10 C18,16 23,16 28,6Z" fill="none" stroke="${c}" stroke-width="1.2" opacity="${o}"/><circle cx="28" cy="28" r="5" fill="none" stroke="${c}" stroke-width="0.8" opacity="${o * 0.6}"/><circle cx="28" cy="28" r="2" fill="${c}" opacity="${o * 0.3}"/></svg>`

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'green', name: 'Зелёная', light: '#EEEED2', dark: '#769656' },
  { id: 'classic', name: 'Классика', light: '#F0D9B5', dark: '#B58863' },
  { id: 'ocean', name: 'Океан', light: '#DEE3E6', dark: '#8CA2AD' },
  { id: 'hodkonem', name: 'Ход Конём', light: '#E8D5F5', dark: '#7C3AED' },
  { id: 'dark', name: 'Тёмная', light: '#B0B0B0', dark: '#505050' },
  { id: 'wood', name: 'Дерево', light: '#E6CFA7', dark: '#9E7A47' },
  { id: 'ice', name: 'Лёд', light: '#E0F0FF', dark: '#6FA8DC' },
  { id: 'rose', name: 'Розовая', light: '#FCE4EC', dark: '#D48FA3' },
  {
    id: 'shanyrak',
    name: 'Шаңырақ',
    light: '#E8D5B8',
    dark: '#4A2028',
    ornament: { light: shanyrakSvg('#8b6914', 0.25), dark: shanyrakSvg('#d4a84b', 0.18) },
  },
  {
    id: 'syrmak',
    name: 'Сырмақ',
    light: '#D4886A',
    dark: '#2D1810',
    ornament: { light: syrmakSvg('#5a1e08', 0.22), dark: syrmakSvg('#d4a843', 0.18) },
  },
  {
    id: 'koktu',
    name: 'Көк Ту',
    light: '#F0D060',
    dark: '#1A65A8',
    ornament: { light: koktuSvg('#a07810', 0.18), dark: koktuSvg('#f0d060', 0.15) },
  },
]

// веб звал зелёную «chesscom» — принимаем оба id
export const getBoardTheme = (id: string): BoardTheme =>
  BOARD_THEMES.find((t) => t.id === id || (id === 'chesscom' && t.id === 'green')) ?? BOARD_THEMES[0]
