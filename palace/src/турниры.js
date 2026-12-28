export const СТАТУСЫ = { upcoming: 'Скоро', active: 'Идёт', paused: 'Пауза', finished: 'Завершён' }
const ПОРЯДОК = { active: 0, upcoming: 1, paused: 2, finished: 3 }

export async function списокТурниров(db, uid) {
  const { data, error } = await db
    .from('tournaments')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  let мои = new Set()
  if (uid) {
    const { data: участия } = await db
      .from('tournament_participants')
      .select('tournament_id')
      .eq('user_id', uid)
    мои = new Set((участия || []).map((с) => с.tournament_id))
  }
  return (data || [])
    .map((т) => ({
      id: т.id,
      имя: String(т.name || 'Турнир').slice(0, 80),
      статус: т.status,
      метка: СТАТУСЫ[т.status] || '',
      начало: т.start_time || null,
      контрол: т.time_control ? String(т.time_control).slice(0, 20) : '',
      формат: т.format === 'knockout' ? 'Плей-офф' : 'Швейцарская',
      мест: Number(т.max_participants) || 0,
      участвую: мои.has(т.id),
    }))
    .sort((а, б) => (ПОРЯДОК[а.статус] ?? 4) - (ПОРЯДОК[б.статус] ?? 4))
}

export async function вступит(db, uid, турнир) {
  if (!uid) return { ok: false, текст: 'Войдите в аккаунт' }
  const { data: есть } = await db
    .from('tournament_participants')
    .select('id')
    .eq('tournament_id', турнир)
    .eq('user_id', uid)
  if (есть && есть.length) return { ok: true, текст: 'Ты уже в списке участников.' }
  const { data: профил } = await db.from('profiles').select('elo_rating').eq('id', uid).single()
  const { error } = await db.from('tournament_participants').insert({
    tournament_id: турнир,
    user_id: uid,
    tournament_rating: профил?.elo_rating || 1200,
  })
  if (error && error.code !== '23505')
    return { ok: false, текст: 'Не удалось записаться. Попробуй ещё раз.' }
  return { ok: true, текст: 'Ты в списке участников!' }
}

export async function покинут(db, uid, турнир) {
  if (!uid) return { ok: false, текст: 'Войдите в аккаунт' }
  const { error } = await db
    .from('tournament_participants')
    .delete()
    .eq('tournament_id', турнир)
    .eq('user_id', uid)
  if (error) return { ok: false, текст: 'Не удалось выйти из турнира.' }
  return { ok: true, текст: 'Ты вышел из турнира.' }
}

export function когда(начало, сейчас = Date.now()) {
  if (!начало) return ''
  const дата = new Date(начало)
  if (Number.isNaN(дата.getTime())) return ''
  const два = (ч) => String(ч).padStart(2, '0')
  const текст =
    два(дата.getDate()) +
    '.' +
    два(дата.getMonth() + 1) +
    ' в ' +
    два(дата.getHours()) +
    ':' +
    два(дата.getMinutes())
  const осталос = дата.getTime() - сейчас
  if (осталос <= 0 || осталос > 48 * 3600000) return текст
  const часов = Math.floor(осталос / 3600000),
    минут = Math.floor((осталос % 3600000) / 60000)
  return текст + ' · через ' + (часов ? часов + ' ч ' : '') + минут + ' мин'
}
