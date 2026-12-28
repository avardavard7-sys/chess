import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { краски, горизонт } from './экспресс-краски.js'
import { ДОРОЖКА as L, СКАТ, КРЫША, ВАГОН, ДЛИНА } from './забег.js'

const cream = 0xffefd0,
  brass = 0xffb33b,
  iron = 0x223148,
  pine = 0x035956,
  red = 0xe83830
const white = 0xffffff,
  pi = Math.PI
// Запекаем локальные трансформации, цвет и UV один раз на тип объекта.
function модель(T, draw) {
  const positions = [],
    normals = [],
    colors = [],
    uv = [],
    indices = []
  const tint = new T.Color(),
    box = new T.BoxGeometry(),
    quad = new T.PlaneGeometry()
  function shape(g, x, y, z, w, h, d, color, t = 0, rx = 0, ry = 0, rz = 0) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
    const norm = new T.Matrix3().getNormalMatrix(m),
      v = new T.Vector3()
    const { position, normal, uv: st } = g.attributes,
      start = positions.length / 3
    tint.set(color)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m)
      positions.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).applyNormalMatrix(norm)
      normals.push(v.x, v.y, v.z)
      colors.push(tint.r, tint.g, tint.b)
      if (!t) uv.push(0.125, 0.875)
      else
        uv.push(
          ((t % 4) + 0.012 + st.getX(i) * 0.976) / 4,
          1 - (Math.floor(t / 4) + 0.988 - st.getY(i) * 0.976) / 4,
        )
    }
    for (let i = 0; i < (g.index?.count ?? position.count); i++)
      indices.push(start + (g.index ? g.index.getX(i) : i))
  }
  const b = (...args) => shape(box, ...args)
  const q = (x, y, z, w, h, t, ry = 0, rx = 0, color = white) =>
    shape(quad, x, y, z, w, h, 1, color, t, rx, ry)
  const round = (x, y, z, w, h, d, r, a) =>
    shape(new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, 1, 1, 1, a)
  const post = (x, y, z, r, h, a, top = r) =>
    shape(new T.CylinderGeometry(top, r, h, 10), x, y, z, 1, 1, 1, a)
  draw({ b, q, round, post, shape })
  const out = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    out.setAttribute(key, new T.Float32BufferAttribute(data, size))
  out.setIndex(indices)
  return out
}

function вагон(T, color) {
  return ({ b, q, round, post, shape }) => {
    const mid = -ВАГОН / 2
    b(0, 0.34, mid, 1.65, 0.51, ВАГОН - 0.29, iron)
    round(0, 1.5, mid, 2.09, 2.45, ВАГОН, 0.24, color)
    round(0, 1.91, mid, 2.1, 1.28, ВАГОН + 0.02, 0.21, cream)
    round(0, 2.62, mid, 2.05, 0.36, ВАГОН - 0.04, 0.16, iron)
    b(0, 2.802, mid, 1.68, 0.017, ВАГОН - 0.4, 0x587083)
    for (const x of [-0.84, 0.84]) b(x, 2.813, mid, 0.06, 0.025, ВАГОН - 0.4, brass)
    for (let i = 0; i < 7; i++) b(0, 2.818, -0.72 - i * 0.74, 0.96, 0.017, 0.09, iron)
    q(0, 1.935, 0.025, 1.87, 1.09, 4)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const z = -0.955 - 1.36 * k
        q(1.055 * s, 1.93, z, 1.24, 0.95, 5, (s * pi) / 2)
        b(1.049 * s, 1.38, z, 0.04, 0.068, 1.32, brass)
      }
      for (const z of [-0.85, -1.65, -4.35, -5.15]) {
        shape(
          new T.CylinderGeometry(0.35, 0.35, 0.21, 12),
          s * 0.85,
          0.35,
          z,
          1,
          1,
          1,
          iron,
          0,
          0,
          0,
          pi / 2,
        )
      }
      for (const y of [0.61, 1.16, 1.24]) b(s * 1.047, y, mid, 0.02, 0.036, 5.62, brass)
      b(s * 0.64, 1.27, 0.026, 0.78, 0.042, 0.05, brass)
      for (const [r, z, a] of [
        [0.193, 0.028, iron],
        [0.159, 0.066, brass],
        [0.122, 0.09, 0xfffbc4],
      ]) {
        shape(new T.CylinderGeometry(r, r, 0.048, 14), s * 0.7, 0.91, z, 1, 1, 1, a, 0, pi / 2)
      }
      b(s * 0.925, 0.86, 0.02, 0.031, 0.5, 0.065, cream)
    }
    q(0, 0.934, 0.05, 0.57, 0.58, 9)
    round(0, 0.34, 0.047, 1.95, 0.21, 0.28, 0.089, iron)
    b(0, 0.36, 0.19, 1.75, 0.04, 0.03, brass)
  }
}
function квартал(T, тип, seed) {
  return ({ b, q, post, shape }) => {
    let n = seed + 43
    const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
    const фасады = [0xffb376, 0xff8462, 0xffd37f, 0x79d8c7, 0xffac94, 0x87cfe8]
    const green = [0x178574, 0x46b954, 0xb3d144, 0x6dc641]
    const leaf = new T.IcosahedronGeometry(1, 1),
      куст = new T.IcosahedronGeometry(1, 0)
    function tree(x, z) {
      post(x, 1.38, z, 0.16, 2.9, 0x653c35, 0.095)
      for (let k = 0; k < 10; k++) {
        let a = k * 2.4
        shape(
          leaf,
          x + 0.68 * Math.cos(a),
          2.58 + 0.177 * k,
          z + 0.64 * Math.sin(a),
          0.87,
          1.04,
          0.88,
          green[Math.floor(k / 3)],
          0,
          a,
          0,
          a,
        )
      }
    }
    for (let s of [-1, 1]) {
      const quay = тип === 1 && s === 1
      b(7.04 * s, 0.04, 0, 7.1, 0.26, 18, 0xe2c9af)
      b(3.65 * s, 0.18, 0, 0.31, 0.35, 18, cream)
      b(3.65 * s, 0.37, 0, 0.22, 0.06, 18, brass)
      for (let i = 0; i < 18; i++) {
        b(3.61 * s, 0.15, i - 8.5, 0.38, 0.22, 0.97, i % 2 ? iron : cream)
        b(s * 3.9, 0.59, i - 8.5, 0.055, 0.86, 0.055, iron)
      }
      b(s * 3.9, 1, 0, 0.1, 0.1, 18, iron)
      b(s * 3.9, 0.95, 0, 0.085, 0.08, 18, brass)
      if (!quay) {
        if (seed % 3 === 1 && s === -1) {
          const x = s * 12.8
          b(x, 10, 1, 4.8, 20, 4.8, 0xde8860, 2)
          for (let h of [16, 20]) {
            b(x, h, 1, 5.2, 0.34, 5.2, cream)
            b(x, h + 0.29, 1, 5.4, 0.18, 5.4, brass)
          }
          q(x, 18.09, 3.43, 3.08, 3.08, 10)
          q(x + 2.43, 18.09, 1, 3.08, 3.08, 10, pi / 2)
          post(x, 22.59, 1, 3.62, 4.6, pine, 0.58)
          post(x, 25.64, 1, 0.13, 2.6, brass)
        }

        for (let i = 0; i < 2; i++) {
          const z = i * 9 - 4.5,
            wall = 8.1 + rand() * 1.7,
            h = тип === 2 ? 12 : 7 + Math.floor(3 * rand()) * 2.66
          const a = фасады[Math.floor(rand() * фасады.length)]
          b(s * (wall + 3), h / 2, z, 6, h, 8.98, a, 2)
          b(s * (wall + 3), h + 0.14, z, 6.5, 0.31, 9, cream)
          b(s * (wall + 3), h + 0.97, z, 6.1, 1.4, 8.79, iron, 14)
          b(s * (wall + 3), h + 1.8, z - 2.9, 0.49, 1.7, 0.7, 0xcb6340)
          for (let k = 0; k < 3; k++) {
            const wz = z + (k - 1) * 2.77
            q(s * (wall - 0.115), 1.63, wz, 2.55, 2.91, 3, (-s * pi) / 2)
            for (let y = 4.95; y < h - 0.6; y += 2.66) {
              q(s * (wall - 0.115), y, wz, 1.46, 1.99, 3, (-s * pi) / 2)
              b(s * (wall - 0.16), y - 1.01, wz, 0.36, 0.155, 1.72, cream)
              b(s * (wall - 0.08), y + 1.04, wz, 0.29, 0.15, 1.68, cream)
              if (k === 1) {
                b(s * (wall - 0.39), y - 0.96, wz, 0.8, 0.175, 2, cream)
                b(s * (wall - 0.71), y - 0.36, wz, 0.068, 0.065, 2, iron)
                for (let l = -3; l <= 3; l++)
                  b(s * (wall - 0.71), y - 0.67, wz + l * 0.3, 0.043, 0.65, 0.045, iron)
              }
            }
          }
          for (let j = 0; j < 15; j++) {
            let color = j % 2 ? cream : (seed + i) % 2 ? red : pine
            b(s * (wall - 0.7), 3.3, z + (j - 7) * 0.56, 1.66, 0.11, 0.56, color, 0, 0, 0, 0.32 * s)
            b(s * (wall - 1.45), 2.89, z + (j - 7) * 0.56, 0.1, 0.32, 0.56, color)
          }
          for (const k of [-1, 1]) b(s * (wall - 0.1), h / 2, z + 4.29 * k, 0.34, h, 0.35, cream)
          b(s * (wall - 0.1), h - 0.33, z, 0.32, 0.14, 9, cream)
          if (!i) {
            b(s * (wall - 0.94), 5.35, z + 3.75, 1.92, 1.95, 0.18, brass)
            q(s * (wall - 0.94), 5.35, z + 3.85, 1.81, 1.84, 9)
          }
        }
      } else {
        b(8.45, 0.42, 0, 0.52, 0.8, 18, cream)
        b(16, -1.05, 0, 17, 0.25, 18, 0x40b8c4)
        post(15, 1.25, 1, 0.05, 4.2, iron)
        shape(new T.ConeGeometry(1.25, 3.6, 3), 15.44, 1.21, 1, 1, 1, 0.34, cream)
        b(15, -0.52, 1, 3.7, 0.56, 1, red)
      }
      tree(s * 5.7, (seed + (s === 1 ? 1 : 0)) % 2 ? 6 : -6)
      for (let i = 0; i < 3; i++) {
        b(s * 4.87, 0.42, -6 + i * 6, 1, 0.56, 3.6, cream)
        for (let k = 0; k < 6; k++)
          shape(
            куст,
            4.87 * s,
            0.89,
            -7.5 + 6 * i + k * 0.6,
            0.61,
            0.52 + rand() * 0.25,
            0.65,
            green[k % 3],
            0,
            k,
          )
      }
      post(s * 4.25, 2.58, 0.8, 0.108, 5.25, iron, 0.072)
      post(s * 4.25, 0.51, 0.8, 0.23, 0.68, pine, 0.17)
      for (let y of [0.95, 3.2, 4.91]) post(s * 4.25, y, 0.8, 0.15, 0.11, brass)
      post(s * 4.25, 5.43, 0.8, 0.19, 0.55, 0xfff9ac, 0.29)
      post(s * 4.25, 5.88, 0.8, 0.39, 0.37, iron, 0.025)
      post(s * 4.25, 6.14, 0.8, 0.075, 0.18, brass)
    }
    if (тип === 2) {
      for (let s of [-1, 1]) {
        b(4.41 * s, 4, 5, 0.61, 8, 0.65, pine)
        b(4.41 * s, 7.4, 5, 0.85, 0.53, 0.86, brass)
        b(3.25 * s, 7.03, 5, 0.25, 3.1, 0.32, pine, 0, 0, 0, -s * 0.76)
        b(5.75 * s, 8.49, 0, 5.6, 0.2, 18, 0x12506a)
        for (let i = -2; i <= 2; i++)
          b(1.5 * s, 8.8, 4 * i, 3.33, 0.12, 0.12, brass, 0, 0, 0, -0.23 * s)
      }
      b(0, 8.15, 5, 10, 0.36, 0.48, pine)
      b(0, 8.43, 5, 10, 0.11, 0.57, brass)
      q(0, 7.38, 5.28, 1.65, 1.65, 10)
    } else if (seed % 2 === 0) {
      b(0, 6.11, 0.8, 8.57, 0.035, 0.035, iron)
      for (let i = -7; i <= 7; i++)
        shape(
          new T.ConeGeometry(0.25, 0.63, 3),
          i * 0.53,
          5.8,
          0.8,
          1,
          1,
          1,
          [red, brass, 0x21a6c2][(i + 9) % 3],
          0,
          pi,
          0.7,
        )
    }
  }
}

export function экспресс(T, мир, слабое) {
  const atlas = краски(T)
  const mat = new T.MeshStandardMaterial({ vertexColors: true, map: atlas, roughness: 0.69 })
  const изгиб = { value: 0 }
  mat.onBeforeCompile = (h) => {
    h.uniforms.bend = изгиб
    h.vertexShader =
      'uniform float bend;\n' +
      h.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec4 mvPosition=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition;
 #endif
 mvPosition=modelMatrix*mvPosition;
 float farZ=max(0.,-mvPosition.z-12.);
 mvPosition.x+=bend*farZ*farZ;
 mvPosition=viewMatrix*mvPosition;
 gl_Position=projectionMatrix*mvPosition;`,
      )
    h.fragmentShader = h.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float edge=1.-abs(dot(normal,normalize(vViewPosition)));
 outgoingLight+=vec3(.1,.115,.15)*edge*edge*edge;
 #include <opaque_fragment>`,
    )
  }
  const фон = new T.Mesh(
    new T.PlaneGeometry(492, 215),
    new T.MeshBasicMaterial({ map: горизонт(T), fog: false, toneMapped: false }),
  )
  фон.position.set(0, 27, -143)
  мир.add(фон)
  const pool = [],
    matrix = new T.Matrix4()
  function тип(draw, max = 16, shadows = true) {
    const mesh = new T.InstancedMesh(модель(T, draw), mat, max)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.castShadow = shadows && !слабое
    mesh.receiveShadow = !слабое
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pool.push(mesh)
    мир.add(mesh)
    return (x, y, z, angle = 0, size = 1) => {
      matrix.makeRotationY(angle)
      if (size !== 1) matrix.scale(new T.Vector3(size, size, size))
      mesh.setMatrixAt(mesh.count++, matrix.setPosition(x, y, z))
    }
  }
  const путь = тип(
    ({ q, b }) => {
      for (let i = -1; i <= 1; i++) {
        for (let j = 0; j < 4; j++) q(i * L, 0, j * 4.5 - 6.75, L, 4.5, 1, 0, -pi / 2)
        for (let s of [-1, 1]) {
          let x = i * L + s * 0.72
          b(x, 0.026, 0, 0.105, 0.05, 18, iron)
          b(x, 0.066, 0, 0.081, 0.034, 18, 0xdce7e9)
          b(x + 0.03, 0.086, 0, 0.014, 0.008, 18, white)
        }
      }
    },
    12,
    false,
  )
  const город = Array.from({ length: 3 }, (_, i) =>
    Array.from({ length: 3 }, (_, k) => тип(квартал(T, i, i * 3 + k), 8)),
  )
  const состав = [pine, 0xc52932, 0x0b63bc].map((v) => тип(вагон(T, v), 24))
  const спуск = тип(({ b, q }) => {
    const angle = Math.atan2(КРЫША, СКАТ),
      длина = Math.hypot(КРЫША, СКАТ)
    b(0, КРЫША / 2 - 0.087, СКАТ / 2, 2.13, 0.18, длина, iron, 0, angle)
    q(0, КРЫША / 2 + 0.024, СКАТ / 2, 1.88, длина, 11, 0, -pi / 2 + angle)
    for (let s of [-1, 1]) b(1.01 * s, КРЫША / 2, СКАТ / 2, 0.13, 0.23, длина, brass, 0, angle)
  })
  const преграды = ['пешки', 'арка'].map((_, i) =>
    тип(({ b, q, post }) => {
      const y = i ? 1.86 : 0.52,
        h = i ? 1.27 : 0.81
      for (let s of [-1, 1]) {
        b(s * 0.96, y / 2, 0, 0.13, y, 0.2, iron)
        b(s * 0.96, 0.117, 0, 0.29, 0.18, 0.56, iron)
        post(s * 0.91, y + h / 2 + 0.13, 0, 0.097, 0.21, brass)
      }
      b(0, y, 0, 2.19, h + 0.11, 0.23, cream)
      q(0, y, 0.12, 2.12, h, 7 + i)
    }, 28),
  )
  const деньги = [6, 13].map((t) =>
    тип(
      ({ shape }) => {
        shape(
          new T.CylinderGeometry(0.32, 0.32, 0.095, 20).rotateY(-pi / 2),
          0,
          0,
          0,
          1,
          1,
          1,
          white,
          t,
          pi / 2,
        )
      },
      80,
      false,
    ),
  )
  // Мягкое свечение в один вызов отрисовки без полноэкранного прохода.
  const light = document.createElement('canvas')
  light.width = light.height = 64
  const brush = light.getContext('2d'),
    gain = brush.createRadialGradient(32, 32, 1, 32, 32, 32)
  gain.addColorStop(0, '#fff9c6f0')
  gain.addColorStop(0.22, '#ffbe4899')
  gain.addColorStop(1, '#ffb70000')
  brush.fillStyle = gain
  brush.fillRect(0, 0, 64, 64)
  const свет = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(light),
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
    120,
  )
  свет.frustumCulled = false
  мир.add(свет)
  function луч(x, y, z, r) {
    if (z < -36 || z > 4) return
    const shift = изгиб.value * Math.max(0, -z - 12) ** 2
    свет.setMatrixAt(свет.count++, matrix.makeScale(r, r, 1).setPosition(x + shift, y, z))
  }
  const финиш = тип(({ b, q }) => {
    for (let s of [-1, 1]) b(s * 3.45, 3, 0, 0.3, 6, 0.34, brass)
    b(0, 5.23, 0, 7.4, 1.58, 0.21, brass)
    q(0, 5.23, 0.12, 7.28, 1.45, 12)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 2; j++)
        b((i - 7.5) * 0.42, 0.098, j * 0.42, 0.42, 0.03, 0.42, (i + j) % 2 ? iron : white)
  }, 1)
  return (с, время) => {
    for (let m of pool) m.count = 0
    свет.count = 0
    const pos = с.поз,
      далеко = слабое ? 75 : 110
    изгиб.value = 0.0035 * Math.sin(pos * 0.016 + 0.85)
    фон.position.x = изгиб.value * 3000
    for (let i = Math.floor(pos / 18) - 1; i <= Math.ceil((pos + далеко) / 18); i++) {
      const z = pos - i * 18
      путь(0, 0, z)
      город[Math.floor(Math.abs(i) / 7) % 3][(i + 3) % 3](0, 0, z)
    }
    const rows = с.трасса.ряды
    for (let j = Math.max(0, с.ряд - 2); j < rows.length; j++) {
      const row = rows[j],
        z = pos - row.z
      if (z < -далеко) break
      if (z > ВАГОН + 8) continue
      row.виды.forEach((v, k) => {
        const x = (k - 1) * L
        if (v === 'ладья' || row.мост === k) {
          if (z > 0 && Math.abs(x - с.x) < 1.23 && row.мост !== k) return
          // Встречный состав замедляется у ряда. Нос достигает игрока ровно в момент проверки.
          const типВагона = (k + row.номер) % 3
          const встречный = row.мост < 0 && типВагона === 2
          const ход = встречный && z < 0 ? Math.min(5.2, -z * 0.47) : 0
          состав[типВагона](x, 0, z - ход)
          if (z < 0 && row.мост !== k)
            for (let side of [-1, 1])
              луч(x + side * 0.7, 0.93, z - ход + 0.17, встречный ? 1.38 : 0.97)
          if (row.мост === k) спуск(x, 0, z)
        } else if (v && z < 0.58) преграды[+(v === 'арка')](x, 0, z)
      })
    }
    let j = Math.max(0, с.ряд - 1)
    for (let i = с.монета; i < с.трасса.монеты.length; i++) {
      const м = с.трасса.монеты[i],
        z = pos - м.z
      if (z < -далеко) break
      while (rows[j] && м.z > rows[j].z + ВАГОН) j++
      const row = rows[j],
        up =
          row?.мост >= 0 && Math.abs(м.x - (row.мост - 1) * L) < 0.1
            ? КРЫША * Math.max(0, Math.min(1, 1 + (м.z - row.z) / СКАТ))
            : 0
      const pull = с.магнит ? Math.max(0, 1 + z / 6) ** 2 : 0
      const фаза = м.z / 2.2
      if (!pull) луч(м.x, м.y + up, z - 0.19, 1.33 + 0.12 * Math.sin(время * 6 + фаза))
      деньги[+!!м.магнит](
        м.x + (с.x - м.x) * pull,
        (м.y + up + 0.057 * Math.sin(время * 4 + фаза)) * (1 - pull) + (0.91 + с.y + с.высота) * pull,
        z * (1 - pull),
        0.86 * Math.sin(время * 3 - фаза * 0.32),
        м.магнит ? 1.51 : 1,
      )
    }
    if (с.роль !== 'марафон' && ДЛИНА - pos < далеко) финиш(0, 0, pos - ДЛИНА)
    свет.instanceMatrix.needsUpdate = true
    for (const m of pool) if (m.count) m.instanceMatrix.needsUpdate = true
  }
}

export function макетЭкспресса(T) {
  const вагончик = new T.Mesh(
    модель(T, вагон(T, red)).translate(0, 0, ВАГОН / 2),
    new T.MeshStandardMaterial({ vertexColors: true, map: краски(T, 512) }),
  )
  вагончик.rotation.x = Math.PI / 2
  вагончик.scale.setScalar(0.38)
  const стенд = new T.Group()
  стенд.add(вагончик)
  return стенд
}
