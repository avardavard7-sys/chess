export const слабоеУстройство =
  (navigator.maxTouchPoints > 0 && (navigator.deviceMemory || 8) <= 4) ||
  (navigator.hardwareConcurrency || 8) <= 4

export const качество = {
  доля: 1,
  слабо: слабоеУстройство,
  среднее: 16,
  медленно: 0,
  быстро: 0,
  учет(прошло, бюджет = 16.67) {
    const мс = Math.min(120, прошло * 1000)
    this.среднее += (мс - this.среднее) * 0.08
    if (this.среднее > Math.max(27, бюджет * 1.38)) {
      this.быстро = 0
      if (++this.медленно > 45 && this.доля > 0.80) {
        this.медленно = 0
        this.доля = Math.max(0.80, this.доля * 0.94)
        this.слабо = true
        return true
      }
    } else if (this.среднее < бюджет * 1.12) {
      this.медленно = 0
      if (++this.быстро > 480 && this.доля < 1) {
        this.быстро = 0
        this.доля = Math.min(1, this.доля * 1.1)
        return true
      }
    } else this.медленно = this.быстро = 0
    return false
  },
}

const поле = (цель) =>
  цель instanceof Element && !!цель.closest('input, textarea, select, [contenteditable=true]')

export const вРамке = (() => {
  try {
    return self !== top && top.location.origin === location.origin
  } catch {
    return false
  }
})()

export function защититЭкран() {
  if (вРамке)
    for (const край of ['верх', 'низ', 'лево', 'право'])
      document.documentElement.style.setProperty('--поле-' + край, '0px')
  for (const событие of ['contextmenu', 'selectstart', 'dragstart'])
    document.addEventListener(
      событие,
      (е) => {
        if (!поле(е.target)) е.preventDefault()
      },
      { capture: true },
    )
  document.addEventListener(
    'touchend',
    () => {
      const выделение = getSelection?.()
      if (выделение && !выделение.isCollapsed && !поле(document.activeElement))
        выделение.removeAllRanges()
    },
    { passive: true },
  )
  if (!вРамке) return
  const сообщит = (значение) => parent.postMessage({ хк: 'ввод', значение }, location.origin)
  document.addEventListener('focusin', (е) => {
    if (поле(е.target) && е.target.type !== 'range' && е.target.tagName !== 'SELECT') сообщит(true)
  })
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!поле(document.activeElement)) сообщит(false)
    }, 120)
  })
  for (const ид of ['enter', 'short'])
    document.getElementById(ид)?.addEventListener('click', () => {
      try {
        const корен = top.document.documentElement
        if (!корен.requestFullscreen || top.document.fullscreenElement) return
        корен
          .requestFullscreen({ navigationUI: 'hide' })
          .then(() => top.screen.orientation?.lock?.('landscape'))
          .catch(() => {})
      } catch {}
    })
}
