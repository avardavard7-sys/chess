import * as T from 'three'
import { PI, V, sin, cos, texture, rand } from './range.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export function fighter() {
  const group = new T.Group(),
    rnd = rand(7463)
  const paint = texture(512, (g, n) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, n, n)
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 4; i++) {
        let x = i * 128,
          y = j * 82
        g.fillStyle = 'rgba(40,28,20,.34)'
        g.fillRect(x, y, 128, 1.4)
        g.fillRect(x, y, 1, 82)
        for (let t = 4; t < 128; t += 12) g.fillRect(x + t, y + 4, 2, 2)
        g.fillStyle = 'rgba(0,0,0,' + rnd() * 0.085 + ')'
        g.fillRect(x, y, 128, 82)
      }
    for (let i = 0; i < 1450; i++) {
      let x = rnd() * n,
        y = rnd() * n
      g.strokeStyle = 'rgba(46,37,28,' + rnd() * 0.46 + ')'
      g.lineWidth = 0.35 + rnd()
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + rnd() * 5 - 2, y + rnd() * 23)
      g.stroke()
    }
  })
  paint.colorSpace = T.SRGBColorSpace
  const metal = (color, metalness = 0.39, roughness = 0.34) =>
    new T.MeshStandardMaterial({
      color,
      map: paint,
      bumpMap: paint,
      bumpScale: 0.012,
      metalness,
      roughness,
      side: T.DoubleSide,
    })
  let red = metal(0xec1428),
    wine = metal(0x9b0d1d),
    white = metal(0xffefd1, 0.25),
    iron = metal(0x666979, 0.68),
    black = metal(0x202632, 0.55),
    gold = metal(0xffb747),
    glass = metal(0x154261, 0.65, 0.17)
  let glow = new T.MeshBasicMaterial({ color: 0xffb447 }),
    hot = new T.MeshBasicMaterial({ color: 0xfff3bb })
  let sets = new Map()
  function spar(m, a, b, radius) {
    let off = new V(...b).sub(new V(...a)),
      mid = new V(...a).addScaledVector(off, 0.5)
    const part = new T.CylinderGeometry(radius, radius * 0.89, off.length(), 9)
    part.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), off.normalize()))
    put(part, m, mid.x, mid.y, mid.z)
  }
  function hinge(name, m, x, y, z, outline) {
    const pts = outline.flatMap(([X, Y, Z]) => [X - x, Y - y, Z - z])
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
    mesh.setIndex([0, 1, 2, 0, 2, 3])
    mesh.computeVertexNormals()
    let part = new T.Mesh(mesh, m)
    part.name = name
    part.position.set(x, y, z)
    group.add(part)
  }
  function put(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    if (!sets.has(m)) sets.set(m, [])
    sets.get(m).push(g.index ? g.toNonIndexed() : g)
  }
  function loft(m, sections, x = 0) {
    let p = [],
      uv = [],
      idx = [],
      n = 28
    for (let j = 0; j < sections.length; j++) {
      let [z, w, h, y] = sections[j]
      for (let i = 0; i <= n; i++) {
        let u = (i / n) * 2 * PI
        p.push(x + sin(u) * w, y + cos(u) * h, z)
        uv.push(i / n, z * 0.12)
        if (i < n && j) {
          let k = j * (n + 1) + i
          idx.push(k - n - 1, k, k + 1, k - n - 1, k + 1, k - n - 1 + 1)
        }
      }
    }
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    put(g, m)
  }
  function panel(m, points, th = 0.07) {
    let p = [],
      uv = [],
      ids = [],
      n = points.length
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        let [x, y, z] = points[i]
        p.push(x, y - j * th, z)
        uv.push((x + y) * 0.19, z * 0.2)
        if (i >= 2) ids.push(j * n, j * n + i - 1, j * n + i)
        if (!j) {
          let k = (i + 1) % n
          ids.push(i, k, i + n, i + n, k, k + n)
        }
      }
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(ids)
    g = g.toNonIndexed()
    g.computeVertexNormals()
    put(g, m)
  }
  function cyl(m, x, y, z, a, b, len, n = 24) {
    put(new T.CylinderGeometry(a, b, len, n), m, x, y, z, PI / 2)
  }
  loft(red, [
    [-9.6, 0.012, 0.012, 0.05],
    [-7.25, 0.52, 0.48, 0.08],
    [-5.3, 0.76, 0.72, 0.13],
    [-3, 0.96, 0.86, 0.13],
    [-1, 1.16, 0.99, 0.1],
    [2, 1.17, 0.9, 0.08],
    [5, 0.77, 0.56, 0.03],
    [7, 0.22, 0.26, 0.15],
    [7.6, 0.04, 0.04, 0.15],
  ])
  loft(black, [
    [-6.6, 0.03, 0.05, 0.51],
    [-5.25, 0.57, 0.57, 0.72],
    [-4, 0.71, 0.76, 0.78],
    [-2.6, 0.74, 0.65, 0.86],
    [-1, 0.64, 0.4, 0.97],
    [1, 0.21, 0.12, 1],
  ])
  loft(glass, [
    [-6.4, 0.06, 0.07, 0.54],
    [-5.2, 0.56, 0.65, 0.73],
    [-4, 0.695, 0.805, 0.78],
    [-2.7, 0.71, 0.7, 0.86],
    [-1.3, 0.58, 0.44, 0.98],
    [-0.55, 0.3, 0.19, 1.04],
  ])
  loft(iron, [
    [-3.85, 0.72, 0.81, 0.79],
    [-3.75, 0.73, 0.81, 0.79],
  ])
  for (let s of [-1, 1]) {
    let x = s * 1.09
    // Leading edge root extensions, inset panel seams, moving surfaces and actuators.
    panel(
      red,
      [
        [0.63 * s, 0.46, -5.72],
        [1.48 * s, 0.35, -3.05],
        [3.76 * s, 0.196, -0.52],
        [1.09 * s, 0.51, -0.4],
      ],
      0.164,
    )
    spar(white, [0.77 * s, 0.484, -5.07], [2.88 * s, 0.27, -1.371], 0.041)
    spar(iron, [s * 1.74, 0.28, -2.22], [s * 7.25, -0.046, 2.51], 0.041)
    for (let j = 0; j < 3; j++) {
      let u = 2.21 + j * 1.57,
        h = 0.34 - 0.054 * u,
        X = s * u
      let index = s < 0 ? 'L' : 'R'
      hinge('aileron' + index, red, X, h, 3.54, [
        [X, h, 3.54],
        [X + s * 1.41, h - 0.079, 3.46],
        [X + s * 1.41, h - 0.121, 3.97],
        [X, h - 0.045, 4.09],
      ])
      spar(iron, [X, h, 3.22], [X, h - 0.01, 3.91], 0.046)
      spar(black, [X, h, 1.045 + j * 0.47], [X, h, 2.91], 0.014)
    }
    hinge(s < 0 ? 'tailL' : 'tailR', wine, s * 1.61, 0.071, 6.22, [
      [1.61 * s, 0.071, 6.22],
      [3.59 * s, -0.2, 6.875],
      [3.31 * s, -0.236, 7.33],
      [1.58 * s, 0.12, 6.78],
    ])
    hinge(s < 0 ? 'rudderL' : 'rudderR', red, s * 1.48, 0.884, 5.398, [
      [s * 1.48, 0.884, 5.398],
      [s * 2.29, 3.057, 5.84],
      [s * 2.31, 3.1, 6.19],
      [s * 1.46, 0.91, 6.083],
    ])
    for (let i = 0; i < 3; i++) {
      let y = 1.28 + i * 0.38,
        z = 5.55 + i * 0.082
      spar(black, [s * (1.569 + i * 0.151), y, z], [s * (1.663 + i * 0.151), y + 0.19, z + 0.047], 0.028)
    }
    for (let i = 0; i < 18; i++) {
      let a = (2 * PI * i) / 18
      spar(
        i % 2 ? iron : black,
        [x + 0.806 * sin(a), 0.806 * cos(a), 5.774],
        [x + 0.708 * sin(a), 0.708 * cos(a), 6.45],
        0.087,
      )
    }
    for (let i = 0; i < 3; i++)
      put(new T.TorusGeometry(0.592 - 0.123 * i, 0.019, 6, 36), i % 2 ? iron : gold, x, 0, 6.603)
    spar(iron, [x, 0.924, 2.42], [x, 0.816, 4.63], 0.025)
    for (let j = 0; j < 14; j++)
      put(new T.SphereGeometry(0.026, 5, 4), iron, x + 0.137 * s, 0.872 - 0.022 * j, 3.67 + j * 0.098)

    loft(
      red,
      [
        [-4, 0.28, 0.29, -0.11],
        [-3, 0.63, 0.57, -0.08],
        [0, 0.86, 0.84, -0.025],
        [3.7, 0.87, 0.91, 0.02],
        [5.25, 0.81, 0.8, 0],
      ],
      x,
    )
    for (let [z, a, b, m] of [
      [5.3, 0.84, 0.85, iron],
      [5.46, 0.82, 0.84, black],
      [5.65, 0.84, 0.84, iron],
      [5.85, 0.78, 0.85, black],
      [6.17, 0.69, 0.79, iron],
      [6.39, 0.69, 0.69, black],
      [6.46, 0.6, 0.61, glow],
      [6.47, 0.44, 0.44, hot],
    ])
      cyl(m, x, 0, z, a, b, 0.24)
    for (let j = 0; j < 20; j++) {
      let a = (j * PI) / 10
      put(
        new T.BoxGeometry(0.135, 0.044, 0.81),
        iron,
        x + 0.77 * sin(a),
        0.77 * cos(a),
        5.96,
        0.16,
        0,
        -a,
      )
    }
    for (let [a, b, m] of [
      [1.33, 5.35, red],
      [5.35, 5.73, white],
      [5.73, 5.86, red],
      [5.86, 5.98, white],
      [5.98, 7.04, red],
      [7.04, 7.38, black],
    ]) {
      let wing = (v, k) => [s * v, 0.31 - v * 0.054, k ? 3.87 - 0.061 * v : -3.83 + 0.866 * v]
      panel(m, [wing(a, 0), wing(b, 0), wing(b, 1), wing(a, 1)], 0.155)
    }
    panel(wine, [
      [2 * s, 0.22, 3],
      [5.2 * s, 0.05, 2.92],
      [5.34 * s, 0.04, 3.56],
      [1.8 * s, 0.24, 3.77],
    ])
    panel(
      red,
      [
        [1.55 * s, 0.05, 3.6],
        [3.76 * s, -0.21, 6.17],
        [3.65 * s, -0.2, 6.94],
        [1.47 * s, 0.12, 6.25],
      ],
      0.13,
    )
    panel(white, [
      [3.1 * s, -0.12, 5.42],
      [3.39 * s, -0.14, 5.68],
      [3.39 * s, -0.14, 6.91],
      [3.1 * s, -0.12, 6.8],
    ])
    for (let [a, b, m] of [
      [0, 0.72, red],
      [0.72, 0.85, white],
      [0.85, 0.94, red],
      [0.94, 1, black],
    ]) {
      let fin = (u, k) => [s * (1.28 + u * 1.23), 0.49 + u * 3.04, k ? 5.28 + 0.64 * u : 1.06 + 3.59 * u]
      panel(m, [fin(a, 0), fin(b, 0), fin(b, 1), fin(a, 1)], 0.105)
    }
    // Hinged surfaces and panel seams follow the wing taper.
    for (let a of [2.15, 3.72, 5.05]) {
      let b = a + 1.17
      for (let [mat, k] of [
        [black, 0],
        [a > 5 ? red : wine, 0.031],
      ]) {
        let flap = (u, z) => [u * s, 0.359 - u * 0.054 + k, z]
        panel(
          mat,
          [
            flap(a + 0.02 + k, 2.91 + k),
            flap(b - k, 2.98 + k),
            flap(b - k, 3.82 - 0.061 * b),
            flap(a + 0.02 + k, 3.82 - 0.061 * a),
          ],
          0.025,
        )
      }
    }
    for (let j = 0; j < 7; j++) {
      const z = 0.17 + 0.24 * j
      put(new T.BoxGeometry(0.45, 0.045, 0.107), black, 1.28 * s, 0.875, z, 0, 0.21 * s, 0.105 * s)
    }
    for (let z of [2.16, 3.63, 4.98]) {
      const r = z === 4.98 ? 0.827 : 0.895
      put(new T.TorusGeometry(r, 0.024, 6, 28), z === 4.98 ? gold : wine, x, 0.02, z)
    }
    // Inlet housings, canards and nav lights
    cyl(iron, x, -0.09, -3.13, 0.55, 0.48, 0.47)
    cyl(black, x, -0.09, -3.39, 0.46, 0.43, 0.11)
    panel(
      red,
      [
        [0.63 * s, 0.44, -4.42],
        [2.42 * s, 0.165, -2.38],
        [2.34 * s, 0.15, -1.85],
        [0.9 * s, 0.32, -2.3],
      ],
      0.096,
    )
    panel(
      white,
      [
        [1.7 * s, 0.32, -3.16],
        [2.42 * s, 0.2, -2.38],
        [2.32 * s, 0.18, -2.22],
        [1.68 * s, 0.33, -2.92],
      ],
      0.028,
    )
    panel(
      black,
      [
        [0.98 * s, 0.42, 3.63],
        [1.85 * s, 0.22, 3.15],
        [3.8 * s, -0.145, 6.19],
        [3.71 * s, -0.17, 6.45],
      ],
      0.034,
    )
    for (let j = 0; j < 3; j++) {
      let q = 2.69 + 0.28 * j
      let pt = (d, t) => [s * (q + d), 0.335 - (q + d) * 0.054, 1.69 + t + d * 0.44]
      panel(j === 1 ? white : gold, [pt(0, 0), pt(0.135, 0), pt(0.135, 0.61), pt(0, 0.61)], 0.018)
    }
    put(
      new T.SphereGeometry(0.096, 10, 6),
      new T.MeshBasicMaterial({ color: s > 0 ? 0x40ffbd : 0xff473f }),
      s * 7.36,
      -0.03,
      2.77,
    )
    for (let h of [3.94, 6.46]) {
      let q = s * h
      cyl(white, q, -0.319, 2.18, 0.136, 0.136, 2.92, 10)
      cyl(black, q, -0.319, 0.45, 0.137, 0.015, 0.56, 10)
      cyl(iron, q, -0.319, 3.67, 0.128, 0.138, 0.16, 10)
      put(new T.BoxGeometry(0.74, 0.04, 0.43), iron, q, -0.32, 3.29)
      put(new T.BoxGeometry(0.043, 0.72, 0.46), white, q, -0.32, 3.32)
    }
    loft(
      white,
      [
        [-1, 0.045, 0.04, 1.096],
        [1, 0.09, 0.045, 1.047],
        [3.9, 0.119, 0.043, 0.778],
        [5, 0.09, 0.034, 0.55],
        [7, 0.051, 0.03, 0.377],
      ],
      s * 0.26,
    )
    put(new T.BoxGeometry(0.12, 0.09, 0.7), s < 0 ? glow : hot, s * 7.36, -0.09, 3.08)
  }
  for (let j = 0; j < 5; j++) {
    put(new T.BoxGeometry(0.26, 0.052, 0.085), iron, 0, 1.107 - 0.022 * j, 1.32 + 0.234 * j)
  }
  cyl(iron, 0, 0.05, -9.99, 0.023, 0.055, 1.13, 10)
  loft(black, [
    [-1.46, 0.047, 0.037, 1.275],
    [0.2, 0.295, 0.14, 1.146],
    [1.93, 0.263, 0.153, 1.011],
    [3.78, 0.07, 0.077, 0.807],
  ])
  panel(
    red,
    [
      [0, 1.183, 0.81],
      [0, 1.578, 1.07],
      [0, 1.644, 1.51],
      [0, 1.176, 1.67],
    ],
    0.04,
  )
  for (let [mat, parts] of sets) group.add(new T.Mesh(mergeGeometries(parts), mat))
  let flameTex = texture(128, (g, n) => {
    let a = g.createRadialGradient(64, 64, 0, 64, 64, 63)
    for (let [t, c] of [
      [0, '#ffffff'],
      [0.28, '#ffcb84ed'],
      [0.53, '#ff7c18a9'],
      [1, '#ea3b0000'],
    ])
      a.addColorStop(t, c)
    g.fillStyle = a
    g.fillRect(0, 0, 128, 128)
  })
  for (let x of [-1.09, 1.09]) {
    let m = new T.Sprite(
      new T.SpriteMaterial({ map: flameTex, depthWrite: false, blending: T.AdditiveBlending }),
    )
    m.scale.set(3.22, 3.22, 1)
    m.position.set(x, 0, 6.76)
    group.add(m)
    for (let j = 0; j < 3; j++) {
      let q = new T.Mesh(
        new T.PlaneGeometry(1.98, 1),
        new T.MeshBasicMaterial({
          map: flameTex,
          side: T.DoubleSide,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      q.rotation.order = 'ZXY'
      q.rotation.x = Math.PI / 2
      q.rotation.z = (j * PI) / 3
      q.name = 'thrust'
      q.position.x = x
      group.add(q)
    }
  }
  return group
}
