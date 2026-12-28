import assert from 'node:assert/strict'
import { создатУспехи } from './успехи.js'
import { списокТурниров, вступит, покинут, когда } from './турниры.js'

const курсы = [
  { id: 'mate1', theme: 'mateIn1' },
  { id: 'fork', theme: 'fork' },
  { id: 'pin', theme: 'pin' },
]
const банк = {
  mateIn1: ['a0', 'a1', 'a2', 'a3', 'a4'],
  fork: ['b0', 'b1', 'b2'],
  pin: ['c0', 'c1'],
}
function база(с) {
  return {
    from(таблица) {
      const з = { условия: {} }
      const цеп = {
        select: () => цеп,
        order: () => цеп,
        eq: (к, в) => ((з.условия[к] = в), цеп),
        single: () => ((з.один = true), цеп),
        delete: () => ((з.удалит = true), цеп),
        upsert(строка) {
          if (с.сбойЗаписи) return Promise.resolve({ error: { message: 'x' } })
          с.записей++
          const и = с.успехи.findIndex(
            (у) => у.user_id === строка.user_id && у.course_id === строка.course_id,
          )
          if (и < 0) с.успехи.push(строка)
          else с.успехи[и] = строка
          return Promise.resolve({ error: null })
        },
        insert(строка) {
          if (
            с.участия.some(
              (у) => у.tournament_id === строка.tournament_id && у.user_id === строка.user_id,
            )
          )
            return Promise.resolve({ error: { code: '23505' } })
          с.участия.push({ id: с.участия.length + 1, ...строка })
          return Promise.resolve({ error: null })
        },
        then(готово) {
          const подходит = (строка) => Object.entries(з.условия).every(([к, в]) => строка[к] === в)
          if (таблица === 'learn_progress')
            return готово(
              с.сбой ? { data: null, error: {} } : { data: с.успехи.filter(подходит), error: null },
            )
          if (таблица === 'tournaments') return готово({ data: с.турниры, error: null })
          if (таблица === 'profiles') return готово({ data: { elo_rating: 1410 }, error: null })
          if (таблица === 'tournament_participants') {
            if (з.удалит) {
              с.участия = с.участия.filter((у) => !подходит(у))
              return готово({ error: null })
            }
            return готово({ data: с.участия.filter(подходит), error: null })
          }
        },
      }
      return цеп
    },
  }
}
const с = {
  записей: 0,
  успехи: [
    { user_id: 'я', course_id: 'mate1', solved_puzzles: ['a1', 'a3', 'старая'], solved_count: 3 },
    { user_id: 'я', course_id: 'pin', solved_puzzles: ['c0', 'c1'], solved_count: 2 },
    { user_id: 'я', course_id: 'нет-такого', solved_puzzles: ['z'], solved_count: 1 },
    { user_id: 'другой', course_id: 'fork', solved_puzzles: ['b0', 'b1', 'b2'], solved_count: 3 },
  ],
  турниры: [
    {
      id: 't1',
      name: 'Зимний кубок',
      status: 'finished',
      start_time: '2026-12-01T10:00:00Z',
      format: 'swiss',
      max_participants: 16,
    },
    {
      id: 't2',
      name: 'Новогодний блиц',
      status: 'upcoming',
      start_time: '2026-12-31T12:00:00',
      time_control: '5+3',
      format: 'knockout',
      max_participants: 8,
    },
    { id: 't3', name: null, status: 'active' },
  ],
  участия: [],
}
let кто = null,
  загрузок = 0
const успехи = создатУспехи(
  база(с),
  () => кто,
  async (тема) => {
    загрузок++
    return банк[тема]
  },
)
const прогресс = { 0: [0, 1], 1: [2] }
assert.equal(await успехи.сверит(курсы, прогресс), null)
assert.equal(await успехи.сохранит(курсы, прогресс, 0), false)
assert.equal(с.записей, 0)

кто = 'я'
assert.equal(await успехи.сверит(курсы, прогресс), true)
assert.deepEqual(прогресс[0], [0, 1, 3])
assert.deepEqual(прогресс[1], [2])
assert.deepEqual(прогресс[2], [0, 1])
const строка = (курс) => с.успехи.find((у) => у.user_id === 'я' && у.course_id === курс)
assert.deepEqual([...строка('mate1').solved_puzzles].sort(), ['a0', 'a1', 'a3', 'старая'])
assert.equal(строка('mate1').solved_count, 4)
assert.deepEqual(строка('fork').solved_puzzles, ['b2'])
assert.deepEqual(строка('pin').solved_puzzles, ['c0', 'c1'])
assert.equal(с.записей, 2)
assert.equal(с.успехи.find((у) => у.user_id === 'другой').solved_count, 3)

assert.equal(await успехи.сверит(курсы, прогресс), false)
assert.equal(с.записей, 2)
прогресс[0].push(4)
assert.equal(await успехи.сохранит(курсы, прогресс, 0), true)
assert.deepEqual([...строка('mate1').solved_puzzles].sort(), ['a0', 'a1', 'a3', 'a4', 'старая'])
assert.ok(загрузок <= 3)
с.сбойЗаписи = true
await assert.rejects(успехи.сохранит(курсы, прогресс, 0))
с.сбойЗаписи = false

const новые = создатУспехи(
  база(с),
  () => 'я',
  async (тема) => банк[тема],
)
const чистый = {}
assert.equal(await новые.сохранит(курсы, чистый, 0), true)
assert.deepEqual(чистый[0], [0, 1, 3, 4])
assert.equal(строка('mate1').solved_count, 5)
с.сбой = true
await assert.rejects(
  создатУспехи(
    база(с),
    () => 'я',
    async (т) => банк[т],
  ).сверит(курсы, {}),
)
с.сбой = false

let список = await списокТурниров(база(с), 'я')
assert.deepEqual(
  список.map((т) => [т.id, т.метка, т.участвую]),
  [
    ['t3', 'Идёт', false],
    ['t2', 'Скоро', false],
    ['t1', 'Завершён', false],
  ],
)
assert.equal(список[0].имя, 'Турнир')
assert.equal(список[1].формат, 'Плей-офф')
assert.equal((await вступит(база(с), null, 't2')).ok, false)
assert.equal((await вступит(база(с), 'я', 't2')).ok, true)
assert.equal(с.участия[0].tournament_rating, 1410)
assert.equal((await вступит(база(с), 'я', 't2')).текст, 'Ты уже в списке участников.')
assert.equal(с.участия.length, 1)
список = await списокТурниров(база(с), 'я')
assert.equal(список.find((т) => т.id === 't2').участвую, true)
assert.equal((await покинут(база(с), 'я', 't2')).ok, true)
assert.equal(с.участия.length, 0)
assert.equal(когда(null), '')
assert.equal(когда('чепуха'), '')
const старт = new Date(2026, 11, 31, 12, 0).getTime()
assert.equal(
  когда(new Date(старт).toISOString(), старт - 90 * 60000),
  '31.12 в 12:00 · через 1 ч 30 мин',
)
assert.equal(когда(new Date(старт).toISOString(), старт + 1000), '31.12 в 12:00')

console.log(
  'PASS  task progress merges with the school site both ways without losing either side; tournaments list, join once, leave',
)
