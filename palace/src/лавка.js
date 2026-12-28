export const НЕТ_ДОСТУПА =
  'Только ученики школы «Ход Конём» могут покупать в магазине. Если вы являетесь учеником, подойдите к администратору, чтобы получить доступ к магазину.'

const адрес = /^(https:\/\/|http:\/\/localhost[:/])/

export function чистыйТовар(т) {
  if (!т || т.id == null || !String(т.name || '').trim()) return null
  return {
    id: т.id,
    name: String(т.name).trim().slice(0, 80),
    description: т.description ? String(т.description).slice(0, 600) : '',
    price: Math.max(0, Math.floor(Number(т.price) || 0)),
    images: (Array.isArray(т.images) ? т.images : [])
      .filter((ф) => typeof ф === 'string' && адрес.test(ф))
      .slice(0, 8),
  }
}

export function кнопкаПокупки(лавка, товар, покупает) {
  if (покупает) return { текст: '⏳ Покупка...', выключена: true }
  if (!лавка.вошел) return { текст: 'Войдите в аккаунт', выключена: true }
  if (!лавка.доступ) return { текст: '🔒 Доступ выдаёт администратор', выключена: false }
  if (лавка.монеты >= товар.price)
    return { текст: '🛒 Купить за ' + товар.price + ' 🪙', выключена: false }
  return { текст: 'Недостаточно коинов', выключена: true }
}

export function создатЛавку(db, ктоЯ, срок = 20000) {
  const лавка = {
    товары: [],
    монеты: 0,
    доступ: false,
    вошел: false,
    готова: false,
    ошибка: false,
    версия: 0,
  }
  let идет = null,
    прочитано = -Infinity
  лавка.загрузит = (заново = false, сейчас = Date.now()) => {
    if (идет) return идет
    if (!заново && сейчас - прочитано < срок) return Promise.resolve(лавка)
    идет = (async () => {
      try {
        const { data, error } = await db
          .from('shop_products')
          .select('*')
          .eq('in_stock', true)
          .order('created_at', { ascending: false })
        if (error) throw error
        лавка.товары = (data || []).map(чистыйТовар).filter(Boolean)
        const uid = ктоЯ()
        лавка.вошел = !!uid
        if (uid) {
          const { data: профил } = await db
            .from('profiles')
            .select('coins, shop_access')
            .eq('id', uid)
            .single()
          if (профил) {
            лавка.монеты = профил.coins || 0
            лавка.доступ = профил.shop_access === true
          }
        }
        лавка.ошибка = false
        прочитано = сейчас
      } catch {
        лавка.ошибка = true
      }
      лавка.готова = true
      лавка.версия++
      идет = null
      return лавка
    })()
    return идет
  }
  лавка.купит = async (товар) => {
    if (!ктоЯ()) return { ok: false, вид: 'вход', текст: 'Войдите в аккаунт!' }
    let ответ
    try {
      ответ = await db.rpc('shop_buy', { p_product: товар.id })
    } catch {
      ответ = { error: true }
    }
    const итог = ответ.data || {}
    if (ответ.error || !итог.ok) {
      const код = ответ.error ? 'server' : итог.error
      if (код === 'no_access') {
        лавка.доступ = false
        return { ok: false, вид: 'доступ', текст: НЕТ_ДОСТУПА }
      }
      if (код === 'not_enough') return { ok: false, вид: 'монеты', текст: 'Недостаточно коинов' }
      if (код === 'not_found') {
        прочитано = -Infinity
        return { ok: false, вид: 'нет', текст: 'Этого товара уже нет в наличии' }
      }
      return { ok: false, вид: 'сбой', текст: 'Не удалось купить. Попробуйте ещё раз' }
    }
    лавка.монеты = итог.coins ?? 0
    лавка.версия++
    return { ok: true, вид: 'куплено', текст: '✅ Вы купили «' + товар.name + '»!' }
  }
  return лавка
}

export async function рейтингШколы(db, сколко = 30) {
  const { data, error } = await db
    .from('profiles')
    .select('id, username, avatar_url, elo_rating, puzzle_rating, games_played, games_won')
    .order('elo_rating', { ascending: false })
    .limit(сколко)
  if (error) throw error
  return (data || [])
    .filter((с) => с && с.username)
    .map((с, место) => ({
      id: с.id,
      место: место + 1,
      имя: String(с.username).slice(0, 40),
      эло: Math.round(Number(с.elo_rating) || 0),
      задачи: Math.round(Number(с.puzzle_rating) || 0),
      партий: Number(с.games_played) || 0,
      побед: Number(с.games_won) || 0,
    }))
}

export function местаВитрины() {
  const места = []
  for (const [край, глубины] of [
    [8.44, [27.65, 30.86]],
    [10.84, [34.07, 37.28, 40.49, 43.7]],
  ])
    for (const d of глубины)
      for (const с of [-1, 1]) места.push({ u: с * край, d, z: 2.75, поворот: (-с * Math.PI) / 2 })
  for (const z of [2.05, 4.25])
    for (const u of [-5.1, -1.7, 1.7, 5.1]) места.push({ u, d: 44.86, z, поворот: 0 })
  return места
}

export function ближнееМесто(места, u, d, предел = 3.1) {
  let лучшее = null,
    даль = предел
  for (const м of места) {
    if (!м.товар) continue
    const р = Math.hypot(u - м.u, d - м.d)
    if (р < даль) {
      даль = р
      лучшее = м
    }
  }
  return лучшее
}
