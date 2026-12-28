const pendingKey = 'hk:google:pending:v1'
const invite = (c) => (/^[a-f0-9]{12}$/.test(c || '') ? c : null)
const avatarIndex = (i) => (Number.isInteger(i) && i >= 0 && i < 12 ? i : 0)
export async function selectGoogle(auth, avatar) {
  const arena = invite(new URLSearchParams(location.search).get('arena'))
  try {
    sessionStorage.setItem(
      pendingKey,
      JSON.stringify({ arena, avatar: avatarIndex(avatar), at: Date.now() }),
    )
  } catch {
    throw Error('Разреши хранение данных сайта и повтори вход.')
  }
  try {
    const { data, error } = await auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: location.origin + '/palace.html',
        queryParams: { prompt: 'select_account' },
        skipBrowserRedirect: true,
      },
    })
    if (error || !data?.url) throw Error()
    const окно = globalThis.top && globalThis.top !== globalThis.self ? globalThis.top : globalThis
    окно.location.assign(data.url)
  } catch {
    sessionStorage.removeItem(pendingKey)
    throw Error('Google не открылся. Попробуй снова или войди по почте.')
  }
}
// Run before creating the SSR client, which otherwise consumes the code automatically.
export function googleReturn() {
  const params = new URLSearchParams(location.search),
    fragment = new URLSearchParams(location.hash.slice(1))
  const code = params.get('code'),
    problem = params.get('error') || fragment.get('error')
  if (!code && !problem && !fragment.has('access_token')) return null
  let pending
  try {
    pending = JSON.parse(sessionStorage.getItem(pendingKey))
    sessionStorage.removeItem(pendingKey)
  } catch {}
  const recent =
    Number.isFinite(pending?.at) &&
    Date.now() - pending.at < 15 * 60000 &&
    pending.at <= Date.now() + 30000
  const arena = recent && invite(pending.arena)
  history.replaceState(null, '', arena ? '/palace?arena=' + arena : '/palace')
  const avatar = recent ? avatarIndex(pending.avatar) : 0
  if (problem === 'access_denied')
    return { avatar, error: 'Вход через Google отменён. Можно выбрать другой аккаунт.' }
  if (problem || !recent || !code || code.length > 1024)
    return { avatar, error: 'Не удалось завершить вход. Нажми «Войти через Google» ещё раз.' }
  return { avatar, code }
}
export async function completeGoogle(auth, callback) {
  if (callback?.error) throw Error(callback.error)
  if (!callback?.code) return false
  const code = callback.code
  delete callback.code
  try {
    const { data, error } = await auth.exchangeCodeForSession(code)
    if (error || !data?.session) throw Error()
    return true
  } catch {
    throw Error('Вход через Google не завершён. Попробуй ещё раз в этой же вкладке.')
  }
}
