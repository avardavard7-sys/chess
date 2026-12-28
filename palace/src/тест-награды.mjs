import assert from 'node:assert/strict'
import { изменениеЭло, звание, исходПартии, создатНаграды, словаНаграды } from './награды.js'

assert.equal(изменениеЭло(1200, 1200, 'win', 5), 20)
assert.equal(изменениеЭло(1200, 1200, 'loss', 5), -20)
assert.equal(изменениеЭло(1200, 1200, 'draw', 5), 0)
assert.equal(изменениеЭло(1200, 1200, 'win', 50), 10)
assert.equal(изменениеЭло(1200, 1200, 'win', 150), 5)
assert.equal(изменениеЭло(2400, 200, 'win', 150), 1)
assert.equal(изменениеЭло(100, 2500, 'loss', 150), -1)
assert.equal(изменениеЭло(0, 200, 'win', 0), 20)
assert.equal(звание(0), '👶 Малыш')
assert.equal(звание(1250), '🎯 Разрядник')
assert.equal(звание(2500), '👑 Гроссмейстер')
assert.equal(исходПартии('Победа белых · мат', true), 'win')
assert.equal(исходПартии('Чёрные сдались', false), 'loss')
assert.equal(исходПартии('Победа чёрных · время', false), 'win')
assert.equal(исходПартии('Ничья · пат', true), 'draw')
assert.equal(исходПартии('Партия остановлена', true), null)
assert.equal(исходПартии('Что-то новое', true), null)
assert.equal(исходПартии('', true), null)

function база(с) {
  return {
    from(таблица) {
      const з = { условия: {} }
      const цеп = {
        select: () => цеп,
        eq: (к, в) => ((з.условия[к] = в), цеп),
        single: () => цеп,
        update(правки) {
          з.правки = правки
          return цеп
        },
        insert(строка) {
          с[таблица].push(строка)
          return Promise.resolve({ error: null })
        },
        then(готово) {
          if (таблица === 'profiles') {
            const п = с.profiles[з.условия.id]
            if (з.правки) {
              if (с.сбойЗаписи) return готово({ error: {} })
              Object.assign(п, з.правки)
              return готово({ error: null })
            }
            return готово(п ? { data: { ...п }, error: null } : { data: null, error: {} })
          }
          if (таблица === 'coin_settings')
            return готово({
              data: с.coin_settings.find((н) => н.mode === з.условия.mode) || null,
              error: null,
            })
        },
      }
      return цеп
    },
  }
}
const с = {
  profiles: {
    я: {
      username: 'Адам',
      elo_rating: 1200,
      games_played: 5,
      rated_games: 5,
      games_won: 3,
      games_lost: 2,
      games_draw: 0,
      coins: 100,
      shop_access: true,
    },
    тренер: { elo_rating: 1900, games_played: 200, rated_games: 200, coins: 0, is_trainer: true },
  },
  coin_settings: [
    { mode: 'medium', win_coins: 15, loss_coins: -5, draw_coins: 5 },
    { mode: 'online', win_coins: 20, loss_coins: -10, draw_coins: 7 },
    { mode: 'kids', win_coins: 5, loss_coins: 0, draw_coins: 2 },
  ],
  game_history: [],
  coin_transactions: [],
}
let кто = null,
  запомнено = []
const памят = { взят: () => запомнено, положит: (с) => (запомнено = с) }
const награды = создатНаграды(база(с), () => кто, памят)
assert.equal(
  await награды.начислит({ ключ: 'а', режим: 'ai', сложност: 'medium', цель: 1300, итог: 'win' }),
  null,
)
assert.equal(await награды.профил(), null)
кто = 'я'
let итог = await награды.начислит({
  ключ: 'а',
  режим: 'ai',
  сложност: 'medium',
  цель: 1300,
  итог: 'win',
  соперник: 'Компьютер',
  позиция: 'fen',
  ходы: [{ san: 'e4' }],
})
const ожидаемое = изменениеЭло(1200, 1300, 'win', 5)
assert.deepEqual(итог, {
  эло: { до: 1200, после: 1200 + ожидаемое, сдвиг: ожидаемое },
  коины: 15,
  всего: 115,
})
assert.equal(с.profiles.я.elo_rating, 1200 + ожидаемое)
assert.equal(с.profiles.я.games_played, 6)
assert.equal(с.profiles.я.games_won, 4)
assert.equal(с.profiles.я.rated_games, 6)
assert.equal(с.profiles.я.rank, '🆕 Новичок')
assert.equal(с.profiles.я.coins, 115)
assert.deepEqual(с.game_history[0], {
  user_id: 'я',
  result: 'win',
  elo_before: 1200,
  elo_after: 1200 + ожидаемое,
  elo_change: ожидаемое,
  moves_json: [{ san: 'e4' }],
  final_fen: 'fen',
  mode: 'ai',
  difficulty: 'medium',
  player_color: 'white',
  opponent_name: 'Компьютер',
})
assert.deepEqual(с.coin_transactions[0], {
  user_id: 'я',
  amount: 15,
  source: 'game',
  description: 'win в ai',
})
assert.equal(
  await награды.начислит({ ключ: 'а', режим: 'ai', сложност: 'medium', цель: 1300, итог: 'win' }),
  null,
)
assert.equal(с.profiles.я.games_played, 6)
const [раз, два] = await Promise.all([
  награды.начислит({ ключ: 'б', режим: 'online', итог: 'loss' }),
  награды.начислит({ ключ: 'б', режим: 'online', итог: 'loss' }),
])
assert.equal([раз, два].filter(Boolean).length, 1)
assert.equal(с.profiles.я.games_played, 7)
assert.equal(с.profiles.я.coins, 105)
assert.equal(с.game_history[1].mode, 'online')
итог = await награды.начислит({ ключ: 'в', режим: 'ai', сложност: 'kids', цель: 200, итог: 'loss' })
assert.equal(итог.коины, 0)
assert.equal(с.coin_transactions.length, 2)
итог = await награды.начислит({ ключ: 'г', режим: 'friend', итог: 'draw' })
assert.equal(итог.коины, 0)
assert.equal(с.profiles.я.games_draw, 1)
assert.equal(
  await награды.начислит({ ключ: 'д', режим: 'ai', сложност: 'medium', цель: 1300, итог: 'ничья' }),
  null,
)
с.сбойЗаписи = true
assert.equal(await награды.начислит({ ключ: 'е', режим: 'online', итог: 'win' }), null)
с.сбойЗаписи = false
с.profiles.я.coins = 3
с.profiles.я.rated_games = 20
итог = await награды.начислит({ ключ: 'ж', режим: 'online', итог: 'loss' })
assert.equal(итог.всего, 0)
assert.ok(с.profiles.я.rank !== '🆕 Новичок')
const сводка = await награды.профил()
assert.equal(сводка.имя, 'Адам')
assert.equal(сводка.коины, 0)
assert.equal(сводка.магазин, true)
assert.ok(сводка.партий >= 9 && сводка.побед === 4)
кто = 'тренер'
итог = await награды.начислит({
  ключ: 'з',
  режим: 'ai',
  сложност: 'medium',
  цель: 1300,
  итог: 'win',
})
assert.equal(итог.эло, null)
assert.equal(с.profiles.тренер.elo_rating, 1900)
assert.equal(с.profiles.тренер.games_played, 201)
assert.equal(итог.коины, 15)
assert.equal(
  словаНаграды({ эло: { сдвиг: 12, после: 1212 }, коины: 15 }),
  'Эло +12 → 1212   ·   Коины +15 🪙',
)
assert.equal(
  словаНаграды({ эло: { сдвиг: -8, после: 1192 }, коины: -5 }),
  'Эло -8 → 1192   ·   Коины -5 🪙',
)
assert.equal(словаНаграды(null), '')
console.log(
  'PASS  Elo and coins after a game follow the site rules: K-factor, opponent rating, coin table by mode, no double award, trainer accounts, history record',
)
