export function создатУспехи(db, ктоЯ, взятИды) {
  const иды = new Map(),
    лишние = new Map(),
    наСервере = new Map()
  let сверено = false
  const тема = (имя) => {
    if (!иды.has(имя))
      иды.set(
        имя,
        взятИды(имя).catch((ошибка) => {
          иды.delete(имя)
          throw ошибка
        }),
      )
    return иды.get(имя)
  }
  async function отправит(курс, индексы) {
    const uid = ктоЯ()
    if (!uid || !индексы?.length) return false
    const список = await тема(курс.theme)
    const набор = new Set([
      ...(лишние.get(курс.id) || []),
      ...индексы.map((и) => список[и]).filter(Boolean),
    ])
    const { error } = await db.from('learn_progress').upsert(
      {
        user_id: uid,
        course_id: курс.id,
        solved_puzzles: [...набор],
        solved_count: набор.size,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,course_id' },
    )
    if (error) throw error
    наСервере.set(курс.id, набор.size)
    return true
  }
  async function сверит(курсы, прогресс) {
    const uid = ктоЯ()
    if (!uid) return null
    const { data, error } = await db
      .from('learn_progress')
      .select('course_id, solved_puzzles')
      .eq('user_id', uid)
    if (error) throw error
    let изменено = false
    for (const строка of data || []) {
      const номер = курсы.findIndex((к) => к.id === строка.course_id)
      if (номер < 0) continue
      const список = await тема(курсы[номер].theme),
        место = new Map(список.map((ид, и) => [ид, и])),
        свои = new Set(прогресс[номер] || []),
        чужие = [],
        присланные = new Set(строка.solved_puzzles || [])
      let добавлено = 0
      for (const ид of присланные) {
        const и = место.get(ид)
        if (и == null) чужие.push(ид)
        else if (!свои.has(и)) {
          свои.add(и)
          добавлено++
        }
      }
      лишние.set(строка.course_id, чужие)
      наСервере.set(строка.course_id, присланные.size)
      if (добавлено) {
        прогресс[номер] = [...свои].sort((а, б) => а - б)
        изменено = true
      }
    }
    сверено = true
    for (const [номер, курс] of курсы.entries()) {
      const всего = (прогресс[номер]?.length || 0) + (лишние.get(курс.id)?.length || 0)
      if (всего > (наСервере.get(курс.id) || 0)) await отправит(курс, прогресс[номер])
    }
    return изменено
  }
  async function сохранит(курсы, прогресс, номер) {
    if (!ктоЯ()) return false
    if (!сверено) return сверит(курсы, прогресс).then(() => true)
    return отправит(курсы[номер], прогресс[номер])
  }
  return { сверит, сохранит }
}
