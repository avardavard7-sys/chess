export function account(net, enter, menuName, connect, me, start, failure, avatar) {
  const deck = document.getElementById('deck')
  if (!net.online) {
    if (location.protocol !== 'file:')
      deck.insertAdjacentHTML('beforeend', '<a class="accountLink" href="/palace">Войти в общий зал</a>')
    return
  }
  menuName.hidden = true
  menuName.style.display = 'none'
  const box = document.createElement('div')
  box.id = 'account'
  enter.before(box)
  box.innerHTML =
    '<div class="authFields" hidden><input name="login" autocapitalize="off" autocomplete="username" placeholder="Логин или почта школы" aria-label="Логин или почта школы"><input type="password" autocomplete="current-password" placeholder="Пароль" aria-label="Пароль"></div><div id="authText" role="status">Проверяем вход…</div>'
  const text = box.lastChild,
    fields = box.firstChild,
    [user, pass] = box.querySelectorAll('input')
  enter.insertAdjacentHTML(
    'afterend',
    '<a class="accountLink" href="?solo=1">Играть без сети</a><button class="accountLink" id="logout" hidden>Выйти из аккаунта</button><a class="accountLink" href="/">В школу</a>',
  )
  const exit = document.getElementById('logout')
  exit.onclick = () => net.logout()
  const provider = document.createElement('div')
  provider.id = 'googleChoice'
  provider.hidden = true
  provider.innerHTML =
    '<button type="button" id="googleLogin"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 18 18"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.49h4.84a4.14 4.14 0 0 1-1.8 2.72v2.25h2.91c1.71-1.57 2.69-3.89 2.69-6.62Z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.95-2.18l-2.91-2.25c-.81.54-1.84.86-3.04.86a5.4 5.4 0 0 1-5.07-3.74H.92v2.33A9 9 0 0 0 9 18Z"/><path fill="#FBBC05" d="M3.93 10.69a5.42 5.42 0 0 1 0-3.38V4.98H.92a9.02 9.02 0 0 0 0 8.04Z"/><path fill="#EA4335" d="M9 3.57c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.64 8.64 0 0 0 9 0 9 9 0 0 0 .92 4.98l3.01 2.33A5.4 5.4 0 0 1 9 3.57Z"/></svg>Войти через Google</button><div class="authOr">или</div>'
  box.prepend(provider)
  const google = provider.firstChild
  const busy = (value) => {
    google.disabled = enter.disabled = exit.disabled = value
  }
  const show = (logged) => {
    fields.hidden = provider.hidden = logged
    exit.hidden = !logged
  }
  async function join() {
    text.textContent = 'Подключаемся к залу…'
    if (!me()) {
      await net.login(user.value, pass.value)
      pass.value = ''
      show(true)
      await connect()
      if (!me()) throw Error(failure() || 'Не удалось войти. Попробуй ещё раз.')
    }
    text.textContent = me().name + ' · Эло ' + (me().elo ?? '—')
    start()
  }
  busy(true)
  async function init() {
    try {
      if (net.avatar != null) text.textContent = 'Завершаем вход через Google…'
      if (await net.finishGoogle()) {
        show(true)
        await join()
        return
      }
      const logged = await net.ready()
      show(logged)
      text.textContent = new URLSearchParams(location.search).has('arena')
        ? logged
          ? 'Тебя пригласили в игру'
          : 'Тебя пригласили в игру · Войди в аккаунт школы'
        : logged
          ? 'Аккаунт школы · Общий зал'
          : 'Войди с аккаунтом «Ход Конём»'
    } catch (e) {
      show(await net.ready().catch(() => false))
      text.textContent = e.message || 'Проверь подключение'
    } finally {
      busy(false)
    }
  }
  google.onclick = async () => {
    busy(true)
    text.textContent = 'Открываем выбор аккаунта Google…'
    try {
      await net.google(avatar())
    } catch (e) {
      text.textContent = e.message
      busy(false)
    }
  }
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  enter.onclick = async () => {
    busy(true)
    try {
      await join()
    } catch (e) {
      text.textContent = /Зал заполнен/.test(e.message)
        ? 'Общий зал сейчас заполнен. Нажми «Играть без сети»: там свой зал, соперники и все игры.'
        : e.message
    } finally {
      busy(false)
    }
  }
  pass.onkeydown = (e) => {
    if (e.key === 'Enter') enter.click()
  }
  init()
}
