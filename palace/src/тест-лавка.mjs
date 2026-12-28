import assert from 'node:assert/strict'
import {
  создатЛавку,
  чистыйТовар,
  кнопкаПокупки,
  рейтингШколы,
  местаВитрины,
  ближнееМесто,
  НЕТ_ДОСТУПА,
} from './лавка.js'

function база(состояние) {
  const запросы = []
  return {
    запросы,
    from(таблица) {
      const з = { таблица, условия: {}, один: false }
      запросы.push(з)
      const цеп = {
        select: () => цеп,
        eq: (поле, значение) => ((з.условия[поле] = значение), цеп),
        order: () => цеп,
        limit: (н) => ((з.предел = н), цеп),
        single: () => ((з.один = true), цеп),
        then(готово) {
          if (состояние.сбой) return готово({ data: null, error: { message: 'x' } })
          if (таблица === 'shop_products')
            return готово({ data: состояние.товары.filter((т) => т.in_stock), error: null })
          if (таблица === 'profiles' && з.один)
            return готово({ data: состояние.профили[з.условия.id] || null, error: null })
          return готово({ data: состояние.рейтинг.slice(0, з.предел), error: null })
        },
      }
      return цеп
    },
    async rpc(имя, { p_product }) {
      assert.equal(имя, 'shop_buy')
      if (состояние.обрыв) throw Error('сеть')
      const п = состояние.профили[состояние.я],
        т = состояние.товары.find((х) => х.id === p_product && х.in_stock)
      if (!п.shop_access) return { data: { ok: false, error: 'no_access' } }
      if (!т) return { data: { ok: false, error: 'not_found' } }
      if (п.coins < т.price) return { data: { ok: false, error: 'not_enough' } }
      п.coins -= т.price
      return { data: { ok: true, coins: п.coins } }
    },
  }
}

const состояние = {
  я: 'u1',
  товары: [
    {
      id: 1,
      name: ' Кубок ',
      price: '300',
      images: ['https://x.test/a.jpg', 'javascript:alert(1)', 5],
      in_stock: true,
    },
    { id: 2, name: 'Рюкзак', description: 'Большой', price: 900, images: null, in_stock: true },
    { id: 3, name: 'Скрытый', price: 10, images: [], in_stock: false },
    { id: 4, name: '', price: 10, in_stock: true },
  ],
  профили: { u1: { coins: 500, shop_access: false } },
  рейтинг: [
    {
      id: 'a',
      username: 'Али',
      elo_rating: 1500.4,
      puzzle_rating: 1300,
      games_played: 10,
      games_won: 7,
    },
    { id: 'b', username: '', elo_rating: 1400 },
    { id: 'c', username: 'Дана', elo_rating: 1200 },
  ],
}
let кто = null
const db = база(состояние)
const лавка = создатЛавку(db, () => кто, 20000)
await лавка.загрузит(false, 1000)
assert.equal(лавка.готова, true)
assert.deepEqual(
  лавка.товары.map((т) => [т.id, т.name, т.price, т.images.length]),
  [
    [1, 'Кубок', 300, 1],
    [2, 'Рюкзак', 900, 0],
  ],
)
assert.equal(лавка.вошел, false)
assert.deepEqual(кнопкаПокупки(лавка, лавка.товары[0], false), {
  текст: 'Войдите в аккаунт',
  выключена: true,
})
assert.equal((await лавка.купит(лавка.товары[0])).вид, 'вход')

кто = 'u1'
const было = db.запросы.length
await лавка.загрузит(false, 5000)
assert.equal(db.запросы.length, было)
await лавка.загрузит(false, 30000)
assert.ok(db.запросы.length > было)
assert.equal(лавка.вошел, true)
assert.equal(лавка.монеты, 500)
assert.equal(лавка.доступ, false)
assert.deepEqual(кнопкаПокупки(лавка, лавка.товары[0], false), {
  текст: '🔒 Доступ выдаёт администратор',
  выключена: false,
})
let итог = await лавка.купит(лавка.товары[0])
assert.equal(итог.ok, false)
assert.equal(итог.текст, НЕТ_ДОСТУПА)
assert.ok(НЕТ_ДОСТУПА.startsWith('Только ученики школы «Ход Конём» могут покупать в магазине.'))
assert.equal(состояние.профили.u1.coins, 500)

состояние.профили.u1.shop_access = true
await лавка.загрузит(true, 31000)
assert.equal(лавка.доступ, true)
assert.equal(кнопкаПокупки(лавка, лавка.товары[0], false).текст, '🛒 Купить за 300 🪙')
assert.deepEqual(кнопкаПокупки(лавка, лавка.товары[1], false), {
  текст: 'Недостаточно коинов',
  выключена: true,
})
assert.equal(кнопкаПокупки(лавка, лавка.товары[0], true).выключена, true)
assert.equal((await лавка.купит(лавка.товары[1])).вид, 'монеты')
const версия = лавка.версия
итог = await лавка.купит(лавка.товары[0])
assert.deepEqual(итог, { ok: true, вид: 'куплено', текст: '✅ Вы купили «Кубок»!' })
assert.equal(лавка.монеты, 200)
assert.equal(лавка.версия, версия + 1)
assert.equal((await лавка.купит(лавка.товары[0])).вид, 'монеты')
состояние.товары[1].in_stock = false
состояние.профили.u1.coins = 5000
assert.equal((await лавка.купит(лавка.товары[1])).вид, 'нет')
состояние.обрыв = true
assert.equal((await лавка.купит(лавка.товары[0])).вид, 'сбой')
состояние.обрыв = false
состояние.сбой = true
await лавка.загрузит(true, 99000)
assert.equal(лавка.ошибка, true)
состояние.сбой = false
await лавка.загрузит(true, 99500)
assert.equal(лавка.ошибка, false)
assert.equal(лавка.товары.length, 1)
const [а, б] = [лавка.загрузит(true, 200000), лавка.загрузит(true, 200000)]
assert.equal(а, б)
await а

assert.equal(чистыйТовар(null), null)
assert.equal(чистыйТовар({ id: 1, name: 'x', price: -5 }).price, 0)
assert.equal(чистыйТовар({ id: 1, name: 'x', price: 'abc' }).price, 0)

const таблица = await рейтингШколы(db, 30)
assert.deepEqual(
  таблица.map((с) => [с.место, с.имя, с.эло]),
  [
    [1, 'Али', 1500],
    [2, 'Дана', 1200],
  ],
)

const места = местаВитрины()
assert.equal(места.length, 20)
for (const м of места) {
  assert.ok(
    Math.abs(м.u) < (м.d < 32.4 ? 8.6 : 11.1) && м.d > 26 && м.d < 45.2 && м.z > 1.5 && м.z < 4.6,
  )
  for (const н of места) if (м !== н) assert.ok(Math.hypot(м.u - н.u, м.d - н.d, м.z - н.z) > 1.9)
}
assert.equal(ближнееМесто(места, -8, 28), null)
места.forEach((м, и) => (м.товар = и < 3 ? { id: и } : null))
assert.equal(ближнееМесто(места, -7.2, 28).товар.id, 0)
assert.equal(ближнееМесто(места, 7.5, 28.2).товар.id, 1)
assert.equal(ближнееМесто(места, 0, 38), null)

console.log(
  'PASS  school shop: products from the admin table, student-only purchase, coins, sold-out and network errors, cache, school rating, 20 display places',
)
