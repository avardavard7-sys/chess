// Вдоль прямых участков расширяем настил к центру. У четырёх лестничных
// площадок сохраняем исходный радиус, чтобы не перекрыть проём марша.
export function крайАтриума(x, y) {
  const r = Math.hypot(x, y)
  if (!r) return 15.3
  const предел = Math.min(15.92 * r / Math.abs(x), 15.32 * r / Math.abs(y))
  const сглаживание = Math.max(0, 0.58 - Math.abs(19 - предел))
  return Math.min(19, предел) - сглаживание * сглаживание / 2.32
}

export function крайПола(x, y) {
  const r = Math.hypot(x, y)
  if (r > 20 || !r) return [x, y]
  const k = 1 + (крайАтриума(x, y) - 19) / r
  return [x * k, y * k]
}

function настил(модель) {
  const копия = модель.clone()
  const p = копия.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y] = крайПола(p.getX(i), p.getY(i))
    p.setXY(i, x, y)
  }
  копия.computeVertexNormals()
  копия.computeBoundingSphere()
  return копия
}

export function галереи(геометрия, детали) {
  const обод = new Map()
  const деревья = детали.filter(([, имя,, м]) => имя === 'urn' && м[11] >= 7.9).map(([, , , м]) => м.slice())
  for (const [код, имя,, м, группа] of детали) {
    const x = м[3], y = м[7], z = м[11]
    if (имя === 'floor8' || имя === 'floor16') геометрия[код] = настил(геометрия[код])
    if (имя === 'rim' && z < 20 && !обод.has(код)) обод.set(код, настил(геометрия[код]))
    if (группа === 'Са' && z >= 7.9) {
      const опора = деревья.find((a) =>
        z >= a[11] && z < a[11] + 5 && Math.hypot(x - a[3], y - a[7]) < 1.7)
      if (опора) {
        const a = опора, r = Math.hypot(a[3], a[7])
        const сдвиг = (крайАтриума(a[3], a[7]) - 19) / r
        м[3] += a[3] * сдвиг
        м[7] += a[7] * сдвиг
      }
    }
    if (имя !== 'pane' || группа !== '02' || Math.abs(Math.hypot(x, y) - 19.12) > 0.04) continue
    const длина = Math.hypot(м[1], м[5])
    if (длина < 0.15) {
      ;[м[3], м[7]] = крайПола(x, y)
      continue
    }
    // Оба конца секции стекла и поручня попадают на общий контур.
    const [x1, y1] = крайПола(x - м[1] / 2, y - м[5] / 2)
    const [x2, y2] = крайПола(x + м[1] / 2, y + м[5] / 2)
    const dx = x2 - x1, dy = y2 - y1
    const k = Math.hypot(м[0], м[4]) / Math.hypot(dx, dy)
    м[0] = dy * k
    м[4] = -dx * k
    м[1] = dx
    м[5] = dy
    м[3] = (x1 + x2) / 2
    м[7] = (y1 + y2) / 2
  }
  return обод
}
