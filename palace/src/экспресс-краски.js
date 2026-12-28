// Один атлас для города, подвижного состава и всей разметки.
function кисти(T, w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  const r = (x, y, w, h, a) => {
    c.fillStyle = a
    c.fillRect(x, y, w, h)
  }
  const grad = (a, b, ...colors) => {
    const g = c.createLinearGradient(0, a, 0, b)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  const dot = (x, y, R, a) => {
    c.fillStyle = a
    c.beginPath()
    c.arc(x, y, R, 0, 2 * Math.PI)
    c.fill()
  }
  function line(points, width, color) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.stroke()
  }
  function word(str, x, y, size, color) {
    c.textAlign = 'center'
    c.font = '900 ' + size + 'px sans-serif'
    c.fillStyle = color
    c.fillText(str, x, y, 500)
  }
  let n = 872
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return { c, r, grad, dot, line, word, rand, tex }
}
export function краски(T, размер = 2048) {
  const { c, r, grad, dot, line, word, rand, tex } = кисти(T, размер, размер)
  c.scale(размер / 2048, размер / 2048)
  const tile = (i, f) => {
    c.save()
    c.translate((i % 4) * 512, Math.floor(i / 4) * 512)
    c.beginPath()
    c.rect(0, 0, 512, 512)
    c.clip()
    f()
    c.restore()
  }
  const gold = grad(0, 512, '#ffbb1b', '#fff8a7', '#ffa305', '#af4902')
  function crown(x, y, k, color) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(-112, 65)
    for (const [u, v] of [
      [-152, -85],
      [-66, -16],
      [0, -119],
      [66, -16],
      [152, -85],
      [112, 65],
    ])
      c.lineTo(u, v)
    c.fill()
    r(-111, 82, 222, 24, color)
    for (const [u, v] of [
      [-152, -85],
      [0, -119],
      [152, -85],
    ])
      dot(u, v, 18, color)
    c.restore()
  }
  function grain(N, alpha) {
    c.globalAlpha = alpha
    for (let i = 0; i < N; i++)
      r(
        512 * rand(),
        512 * rand(),
        rand() * 4 + 1,
        rand() * 3 + 1,
        rand() < 0.5 ? '#fff' : '#120b24',
      )
    c.globalAlpha = 1
  }
  r(0, 0, 2048, 2048, 'white')
  tile(1, () => {
    r(0, 0, 512, 512, '#5b6373')
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 8; i++) {
        const x = (i + (j % 2) * 0.5) * 64,
          y = j * 32
        r(x + 1, y + 1, 62, 30, grad(y, y + 30, '#b9b9b2', '#999292', '#837e82'))
        r(x, y, 64, 32, 'rgba(43,33,53,' + rand() * 0.28 + ')')
      }
    grain(27000, 0.23)
    for (let j = 0; j < 8; j++) {
      const y = j * 64 + 14
      r(44, y - 3, 424, 35, '#322d4099')
      r(48, y, 416, 25, grad(y, y + 22, '#dcc5a0', '#846355', '#604b45'))
      for (let i = 0; i < 26; i++)
        r(48 + rand() * 240, y + rand() * 23, rand() * 165, 1, '#25171b55')
      for (let x of [75, 383]) {
        r(x - 14, y, 74, 24, '#493532')
        dot(x - 5, y + 12, 6, '#a48a77')
        dot(x + 48, y + 12, 6, '#a48a77')
      }
    }
    for (let x of [95, 417]) r(x - 34, 0, 68, 512, '#271d3277')
    for (let x of [0, 508]) r(x, 0, 5, 512, '#41323d88')
  })
  tile(2, () => {
    r(0, 0, 512, 512, grad(0, 512, '#574657', '#f0d4ac', '#ffefd4', '#fffbef'))
    for (let i = 0; i < 12; i++) {
      r(0, 42 * i, 512, 3, '#5b455322')
      r(0, 42 * i + 3, 512, 2, '#ffffff55')
    }
    grain(9000, 0.12)
  })
  function glass(x, y, w, h) {
    r(x, y, w, h, grad(y, y + h, '#102540', '#215477', '#70b9d3', '#c3ebf2'))
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    for (let i = 0; i < 9; i++)
      r(x + (i * w) / 8, y + h * (0.61 + 0.16 * rand()), w / 8 + 1, h, '#16335699')
    line(
      [
        [x + w * 0.65, y],
        [x - w * 0.25, y + h],
      ],
      w * 0.22,
      '#ffffff33',
    )
    line(
      [
        [x + w * 0.91, y],
        [x, y + h],
      ],
      w * 0.06,
      '#ffffff44',
    )
    r(x, y, w, h * 0.05, '#0d142b88')
    c.restore()
  }
  tile(3, () => {
    r(0, 0, 512, 512, '#84564c')
    r(5, 4, 502, 505, '#fff7d9')
    r(18, 20, 476, 484, '#deb680')
    glass(34, 32, 444, 452)
    for (let x of [173, 326]) r(x, 25, 13, 465, '#ffebce')
    r(31, 156, 452, 14, '#ffebce')
    r(12, 479, 488, 22, '#fdf5db')
  })
  tile(4, () => {
    r(0, 0, 512, 512, grad(0, 512, '#0d2038', '#243c51', '#0b172a'))
    r(20, 12, 472, 92, '#0d1925')
    word('ЭКСПРЕСС   07', 256, 81, 56, '#ffdc75')
    for (let x of [18, 264]) {
      glass(x, 121, 229, 365)
      line(
        [
          [x + 115, 484],
          [x + 48, 420],
          [x + 129, 333],
        ],
        9,
        '#0a1e32',
      )
    }
  })
  tile(5, () => {
    r(0, 0, 512, 512, '#142439')
    for (let x of [16, 264]) glass(x, 12, 232, 480)
  })
  tile(6, () => {
    r(0, 0, 512, 512, grad(0, 512, '#ffbe06', '#ffea6b', '#f58402'))
    dot(256, 256, 238, '#b95702')
    dot(256, 256, 223, '#fffbb3')
    dot(256, 256, 209, gold)
    crown(256, 281, 1, '#fff4b8')
    crown(256, 266, 1, '#ba5504')
  })
  for (let i = 0; i < 2; i++)
    tile(7 + i, () => {
      r(0, 0, 512, 512, i ? '#132a53' : '#a42127')
      r(0, 20, 512, 470, i ? '#0574c8' : '#fc4427')
      for (let x = -480; x < 1000; x += 140)
        line(
          [
            [x, 500],
            [x + 135, 10],
          ],
          66,
          '#fff4d5',
        )
      dot(256, 256, 225, i ? '#0a3765' : '#c7291a')
      dot(256, 256, 200, i ? '#008eea' : '#fc411e')
      for (let d of [-65, 65])
        line(
          [
            [135, 256 + (i ? -1 : 1) * (58 + d)],
            [256, 256 + (i ? -1 : 1) * (-63 + d)],
            [377, 256 + (i ? -1 : 1) * (58 + d)],
          ],
          60,
          '#fff',
        )
    })
  tile(9, () => {
    r(0, 0, 512, 512, '#173345')
    r(5, 10, 502, 492, '#ffd67c')
    r(12, 21, 488, 470, '#0d494b')
    crown(256, 185, 1, '#ffe39a')
    word('ХОД КОНЁМ', 256, 414, 74, '#fffadc')
  })
  tile(10, () => {
    r(0, 0, 512, 512, '#183d55')
    dot(256, 256, 252, '#fec476')
    dot(256, 256, 237, '#fffbda')
    for (let i = 0; i < 12; i++) {
      c.save()
      c.translate(256, 256)
      c.rotate((i * Math.PI) / 6)
      r(-8, -223, 16, 42, '#293643')
      c.restore()
    }
    line(
      [
        [143, 185],
        [256, 256],
        [387, 150],
      ],
      21,
      '#293643',
    )
    dot(256, 256, 20, '#bf4c23')
  })
  tile(11, () => {
    r(0, 0, 512, 512, grad(0, 512, '#26ccd0', '#11758a', '#104663'))
    for (let y = 0; y < 4; y++)
      for (let x = -1; x < 4; x++)
        line(
          [
            [128 * x + (y % 2) * 64, y * 128],
            [128 * x + 64 + (y % 2) * 64, 128 * y + 64],
            [128 * x + 128 + (y % 2) * 64, 128 * y],
          ],
          18,
          '#caf6e5',
        )
  })
  tile(12, () => {
    r(0, 0, 512, 512, '#522532')
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) r(i * 64, j * 128, 64, 128, (i + j) % 2 ? '#182434' : '#ffeed2')
    r(110, 15, 292, 482, '#006356')
    word('ФИНИШ', 256, 316, 78, '#fff')
  })
  tile(13, () => {
    r(0, 0, 512, 512, '#162455')
    dot(256, 256, 247, '#84ffff')
    dot(256, 256, 225, '#34238a')
    c.strokeStyle = '#fc3658'
    c.lineWidth = 98
    c.beginPath()
    c.arc(256, 255, 120, 0, Math.PI)
    c.stroke()
    for (let x of [87, 327]) {
      r(x, 130, 98, 133, '#fc3658')
      r(x, 103, 98, 60, '#fff')
    }
  })
  tile(14, () => {
    r(0, 0, 512, 512, grad(0, 512, '#526a85', '#1c3042'))
    for (let i = 0; i < 8; i++) {
      r(0, i * 64, 512, 6, '#122334')
      r(0, i * 64 + 6, 512, 4, '#637b91')
      for (let j = 0; j < 6; j++) r(j * 96 - (i % 2) * 48, i * 64, 4, 64, '#132131')
    }
    grain(4200, 0.14)
  })
  tex.anisotropy = 4
  return tex
}

export function горизонт(T) {
  const { r, c, line, grad, dot, rand, tex } = кисти(T, 2048, 896)
  r(0, 0, 2048, 896, grad(0, 650, '#1269df', '#34bbff', '#a4edff', '#fff1c7'))
  for (let i = 0; i < 50; i++) {
    const x = rand() * 2048,
      y = rand() * 350 + 120
    for (let k = 0; k < 13; k++) {
      const d = rand() * 175,
        R = 15 + Math.sin(d * 0.018) * rand() * 34
      dot(x + d, y - R / 2, R, grad(y - R * 1.4, y + R, '#fffdf5cc', '#e5f7ff33'))
    }
  }
  for (let j = 0; j < 3; j++) {
    let y = 440 + j * 55
    c.beginPath()
    c.moveTo(0, 850)
    for (let x = 0; x <= 2050; x += 9)
      c.lineTo(
        x,
        y +
          Math.cos(x * 0.021 + j) * 22 +
          Math.sin(x * 0.047) * 9 +
          rand() * 16 +
          Math.sin(x * 0.008 + j) * 55,
      )
    c.lineTo(2050, 850)
    c.fillStyle = ['#a5cdec', '#85b3d7', '#739bc5'][j]
    c.fill()
  }
  for (let i = 0; i < 130; i++) {
    let x = rand() * 2048,
      y = 510 + rand() * 122
    r(x, y, 12 + rand() * 37, 170, '#bfd4db')
    r(x + 4, y, 8, 151, '#92afc1')
    for (let k = 0; k < 8; k++) r(x + 4, y + 6 + k * 13, 10, 4, '#f0faf9')
  }
  r(0, 638, 2048, 258, grad(638, 840, '#75d8ed', '#138db2'))
  for (let i = 0; i < 650; i++)
    r(rand() * 2048, 638 + rand() * 260, 2 + rand() * 34, 2, '#fbf9d855')
  return tex
}
