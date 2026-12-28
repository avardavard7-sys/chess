export function изменениеЭло(свое, соперника, итог, партий) {
  const а = Math.max(свое, 800),
    б = Math.max(соперника, 800),
    вес = партий < 30 ? 40 : партий < 100 ? 20 : 10,
    ожидание = 1 / (1 + Math.pow(10, (б - а) / 400)),
    очки = итог === 'win' ? 1 : итог === 'draw' ? 0.5 : 0,
    сдвиг = Math.round(вес * (очки - ожидание))
  if (итог === 'win' && сдвиг < 1) return 1
  if (итог === 'loss' && сдвиг > -1) return -1
  return сдвиг
}

export function звание(эло) {
  if (эло < 200) return '👶 Малыш'
  if (эло < 700) return '🌱 Новичок'
  if (эло < 1200) return '⚔️ Любитель'
  if (эло < 1600) return '🎯 Разрядник'
  if (эло < 2000) return '🔥 Кандидат в мастера'
  if (эло < 2400) return '🏆 Мастер'
  return '👑 Гроссмейстер'
}

export function исходПартии(конец, яБелый) {
  if (!конец || конец.includes('остановлена')) return null
  if (конец.includes('Ничья')) return 'draw'
  const белые = конец.includes('Победа белых') || конец.includes('Чёрные сдались'),
    черные = конец.includes('Победа чёрных') || конец.includes('Белые сдались')
  if (!белые && !черные) return null
  return белые === яБелый ? 'win' : 'loss'
}

export function создатНаграды(db, ктоЯ, памят) {
  const идут = new Set()
  async function профил() {
    const uid = ктоЯ()
    if (!uid) return null
    const { data, error } = await db.from('profiles').select('*').eq('id', uid).single()
    if (error || !data) throw error || Error('Нет профиля')
    return {
      имя: data.username || '',
      эло: data.elo_rating || 0,
      задачи: data.puzzle_rating || 0,
      коины: data.coins || 0,
      партий: data.games_played || 0,
      побед: data.games_won || 0,
      поражений: data.games_lost || 0,
      ничьих: data.games_draw || 0,
      звание: data.rank || звание(data.elo_rating || 0),
      магазин: data.shop_access === true,
    }
  }
  async function начислит(партия) {
    const uid = ктоЯ(),
      метка = uid + ':' + партия.ключ
    if (!uid || !['win', 'loss', 'draw'].includes(партия.итог)) return null
    if (идут.has(метка) || памят.взят().includes(метка)) return null
    идут.add(метка)
    try {
      const { data: п, error } = await db.from('profiles').select('*').eq('id', uid).single()
      if (error || !п) return null
      памят.положит([...памят.взят(), метка].slice(-300))
      const свое = п.elo_rating || 0,
        против = партия.режим === 'ai' ? партия.цель : Math.max(1500, свое),
        сдвиг = изменениеЭло(свое, против, партия.итог, п.games_played || 0),
        новое = Math.max(0, свое + сдвиг),
        служебный = (п.is_trainer || п.is_admin) && партия.режим === 'ai',
        правки = { games_played: (п.games_played || 0) + 1 }
      if (!служебный) {
        const рейтинговых = (п.rated_games || 0) + 1
        правки.elo_rating = новое
        правки.rank = рейтинговых < 10 ? '🆕 Новичок' : звание(новое)
        правки.rated_games = рейтинговых
      }
      const поле = { win: 'games_won', loss: 'games_lost', draw: 'games_draw' }[партия.итог]
      правки[поле] = (п[поле] || 0) + 1
      const запис = await db.from('profiles').update(правки).eq('id', uid)
      if (запис?.error) return null
      await db.from('game_history').insert({
        user_id: uid,
        result: партия.итог,
        elo_before: свое,
        elo_after: свое + сдвиг,
        elo_change: сдвиг,
        moves_json: партия.ходы || [],
        final_fen: партия.позиция || '',
        mode: партия.режим,
        difficulty: партия.сложност || 'medium',
        player_color: партия.цвет || 'white',
        opponent_name: партия.соперник || 'Соперник',
      })
      let коины = 0,
        всего = п.coins || 0
      const { data: правило } = await db
        .from('coin_settings')
        .select('win_coins, loss_coins, draw_coins')
        .eq('mode', партия.режим === 'ai' ? партия.сложност : партия.режим)
        .single()
      if (правило) {
        коины =
          правило[{ win: 'win_coins', loss: 'loss_coins', draw: 'draw_coins' }[партия.итог]] || 0
        const { data: кошелек } = await db.from('profiles').select('coins').eq('id', uid).single()
        всего = Math.max(0, (кошелек?.coins || 0) + коины)
        await db.from('profiles').update({ coins: всего }).eq('id', uid)
        if (коины !== 0)
          await db.from('coin_transactions').insert({
            user_id: uid,
            amount: коины,
            source: 'game',
            description: партия.итог + ' в ' + партия.режим,
          })
      }
      return { эло: служебный ? null : { до: свое, после: новое, сдвиг }, коины, всего }
    } catch {
      return null
    } finally {
      идут.delete(метка)
    }
  }
  return { начислит, профил }
}

export function словаНаграды(итог) {
  if (!итог) return ''
  const части = []
  if (итог.эло)
    части.push('Эло ' + (итог.эло.сдвиг >= 0 ? '+' : '') + итог.эло.сдвиг + ' → ' + итог.эло.после)
  if (итог.коины) части.push('Коины ' + (итог.коины > 0 ? '+' : '') + итог.коины + ' 🪙')
  return части.join('   ·   ')
}
