import * as T from 'three'
export const V = T.Vector3,
  { sin, cos, abs, min, max, hypot, floor, PI, exp } = Math
export const sat = (x) => min(1, max(0, x)),
  smooth = (x) => ((x = sat(x)), x * x * (3 - 2 * x)),
  mix = (a, b, t) => a + (b - a) * t
export function rand(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const dice = rand(900),
  table = Float32Array.from({ length: 65536 }, dice)
function noise(x, z) {
  let a = floor(x),
    b = floor(z),
    u = smooth(x - a),
    v = smooth(z - b),
    i = (a + 257 * b) & 65535
  return mix(
    mix(table[i], table[(i + 1) & 65535], u),
    mix(table[(i + 257) & 65535], table[(i + 258) & 65535], u),
    v,
  )
}
export const channel = (z) =>
  sin(z * 0.00055) * 1330 + sin(z * 0.00142) * 390 + 1800 * sin(z * 0.00022)
export const span = (z) =>
  1020 + 245 * cos(z * 0.0013) + 180 * cos(z * 0.0024) + max(0, -sin(z * 0.00046)) * 1240
export function height(x, z) {
  let dx = x - channel(z),
    valley = abs(dx) - span(z)
  let branch = abs(dx - 10800 * sin(z * 0.00032)) - 625
  let coast = min(
    valley,
    branch,
    abs(sin((x + z * 0.42) * 0.00021 + 1.8)) * 6700 - 580,
    abs(z + 15200 + 2300 * cos(x * 0.0007)) - 1050,
  )
  let a = x * 0.00032 + 31,
    b = z * 0.00032 + 98
  let w = noise(a * 2, b * 2) - 0.5,
    v = noise(b * 2, a * 2) - 0.5
  let dist = coast + 560 * w + 150 * (noise(a * 8, b * 8) - 0.5)
  let apron = smooth((dist + 500) / 3150)
  a += w * 0.31
  b += v * 0.31
  let h = 0,
    amp = 1,
    slope = 0
  for (let j = 0; j < 7; j++) {
    let r = 1 - abs(2 * noise(a, b) - 1)
    slope += abs(0.6 - r) * 0.52
    h += (amp * r * r) / (1 + slope)
    let u = a
    a = 1.74 * a - 1.07 * b + 41
    b = 1.07 * u + 1.74 * b + 12
    amp *= 0.54
  }
  return (
    min(0, dist * 0.56) +
    max(0, min(dist * 0.55, 400)) +
    apron * (3550 * h + noise(x * 0.00017, z * 0.00017) * 1000 - 270)
  )
}
const D = 2048
export function surface(x, z, n = 64) {
  const d = D / n,
    a = floor(x / d) * d,
    b = floor(z / d) * d,
    u = (x - a) / d,
    v = (z - b) / d
  return u + v < 1
    ? height(a, b) * (1 - u - v) + height(a + d, b) * u + height(a, b + d) * v
    : height(a + d, b + d) * (u + v - 1) + height(a + d, b) * (1 - v) + height(a, b + d) * (1 - u)
}
export const bridges = [-3480, -11760, 8700, 21380, -25250].map((z) => ({
  x: channel(z),
  z,
  w: span(z) * 0.69,
  y: 185,
}))
export function obstacle(p) {
  for (let { x, z, w, y } of bridges)
    if (abs(p.z - z) < 23) {
      let u = abs(p.x - x)
      if (
        (u < w && p.y >= y - 28 && p.y <= y + 19) ||
        (u < 5100 && abs(p.y - y) < 19) ||
        (abs(u - w) < 28 && p.y < 485) ||
        (u < w * 2 && abs(p.y - (225 + 235 * (1 - abs(u / w - 1)) ** 2)) < 9)
      )
        return true
    }
  return false
}
export function texture(n, draw) {
  let cv = document.createElement('canvas')
  cv.width = cv.height = n
  draw(cv.getContext('2d'), n)
  let m = new T.CanvasTexture(cv)
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 4
  return m
}
export function terrain(scene, mobile = false) {
  const rnd = rand(61)
  const stone = texture(512, (g, n) => {
    let im = g.createImageData(n, n)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let t = 0,
          amp = 1
        for (let k = 4; k <= 256; k *= 2) {
          let u = (x * k) / n,
            v = (y * k) / n,
            i = floor(u),
            j = floor(v),
            f = (a, b) => table[((a % k) + 257 * (b % k)) & 65535]
          t +=
            amp *
            (0.5 -
              abs(
                2 *
                  mix(
                    mix(f(i, j), f(i + 1, j), u - i),
                    mix(f(i, j + 1), f(i + 1, j + 1), u - i),
                    v - j,
                  ) -
                  1,
              ))
          amp *= 0.71
        }
        let c = min(255, max(20, 191 + t * 85 + rnd() * 38))
        im.data.set([c, c, c, 255], 4 * (x + y * n))
      }
    g.putImageData(im, 0, 0)
  })
  const mat = new T.MeshStandardMaterial({
    map: stone,
    vertexColors: true,
    roughness: 0.88,
    bumpMap: stone,
    bumpScale: 2.7,
    side: T.DoubleSide,
  })
  const forest = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  let cache = new Map(),
    last = '',
    list = []
  function land(i, j, n) {
    const X = i * D,
      Z = j * D,
      d = D / n,
      rnd = rand((i + 32) * 129187 + (j + 20) * 3921)
    let pos = [],
      colors = [],
      uv = [],
      idx = [],
      tree = [],
      tc = []
    for (let b = 0; b <= n; b++)
      for (let a = 0; a <= n; a++) {
        let x = X + a * d,
          z = Z + b * d,
          y = height(x, z)
        pos.push(x, y, z)
        uv.push((x + 0.45 * y) / 280, (z - 0.71 * y) / 280)
        if (a < n && b < n) {
          let k = a + b * (n + 1)
          idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
        }
      }
    let get = (a, b) => pos[3 * (max(0, min(n, a)) + max(0, min(n, b)) * (n + 1)) + 1]
    for (let b = 0; b <= n; b++)
      for (let a = 0; a <= n; a++) {
        let x = X + a * d,
          z = Z + b * d,
          y = get(a, b),
          dx = (get(a + 1, b) - get(a - 1, b)) / ((a === 0 || a === n ? 1 : 2) * d),
          dz = (get(a, b + 1) - get(a, b - 1)) / ((b === 0 || b === n ? 1 : 2) * d)
        let steep = hypot(dx, dz),
          f = noise(x / 163, z / 163),
          m = noise(x / 800, z / 800)
        let snow =
          smooth((0.34 + min(1.29, y / 1580) + 0.64 * f + 0.3 * m - steep - 0.73) * 3.2) *
          smooth((y + 15) / 140)
        let fold = noise((x + z * 0.13) / 74, (y + 0.19 * x) / 18)
        let lit = (0.48 + 0.6 * m + 0.35 * f) * (0.61 + 0.39 * sat(y / 420)) * (0.68 + 0.56 * fold)
        if (steep > 0.72) lit *= 0.78
        if (y > 0 && y < 58) lit *= 0.73
        colors.push(
          lit * mix(0.155, 0.91, snow),
          lit * mix(0.156, 0.953, snow),
          lit * mix(0.193, 1, snow),
        )
        if (
          n >= 32 &&
          y > 15 &&
          y < 805 &&
          steep < 1.18 &&
          a < n &&
          b < n &&
          m > 0.21 &&
          f > 0.19
        ) {
          let count = mobile ? 1 : n === 64 ? 3 : 2
          for (let t = 0; t < count; t++) {
            let u = rnd(),
              v = rnd(),
              xx = x + u * d,
              zz = z + v * d,
              h = 14 + rnd() * 24,
              yy =
                (u + v <= 1
                  ? y * (1 - u - v) + get(a + 1, b) * u + get(a, b + 1) * v
                  : get(a + 1, b + 1) * (u + v - 1) +
                    get(a + 1, b) * (1 - v) +
                    get(a, b + 1) * (1 - u)) -
                h * 0.18
            if (yy < 1) continue
            for (let k = 0; k < 2; k++) {
              let r = k ? h * 0.204 : 0,
                l = k ? 0 : h * 0.204
              tree.push(xx - r, yy, zz - l, xx + r, yy, zz + l, xx, yy + h, zz)
              let c = rnd() * 0.08,
                s = 0.23 + snow * 0.48
              tc.push(0.018, 0.048, 0.051, c, c + 0.05, c + 0.07, s * 0.8, s * 0.95, s)
              if (n === 64 && t === 0) {
                for (let j of [0.24, 0.46]) {
                  tree.push(
                    xx - r * (1 - j),
                    yy + j * h,
                    zz - l * (1 - j),
                    xx + r * (1 - j),
                    yy + j * h,
                    zz + l * (1 - j),
                    xx,
                    yy + h * (0.9 + j * 0.42),
                    zz,
                  )
                  tc.push(0.029, 0.064, 0.071, 0.078, 0.122, 0.123, s * 0.85, s, s)
                }
              }
            }
          }
        }
      }
    for (let side = 0; side < 4; side++)
      for (let t = 0; t <= n; t++) {
        let k = side < 2 ? side * n * (n + 1) + t : (side % 2) * n + t * (n + 1),
          p = pos.length / 3
        pos.push(pos[3 * k], pos[3 * k + 1] - max(220, d * 2), pos[3 * k + 2])
        uv.push(uv[2 * k], uv[2 * k + 1] - 0.7)
        colors.push(...colors.slice(k * 3, k * 3 + 3))
        let e = side < 2 ? 1 : n + 1
        if (t) idx.push(p - 1, k - e, k, p - 1, k, p)
      }
    function geom(p, c) {
      let g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
      return g
    }
    let g = geom(pos, colors)
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    let m = new T.Mesh(g, mat)
    if (tree.length) {
      let tg = geom(tree, tc)
      tg.computeVertexNormals()
      m.add(new T.Mesh(tg, forest))
    }
    scene.add(m)
    return m
  }
  // Keep the previous LOD until its replacement is ready. Spread tile creation across frames.
  let queue = []
  function update(p) {
    const a = Math.round(p.x / 1024),
      b = Math.round(p.z / 1024)
    const cold = !last
    if (last !== a + ',' + b) {
      last = a + ',' + b
      const needed = new Set()
      queue = []
      const radius = mobile ? 6.6 : 8.15
      for (let i = floor(a / 2) - 8; i <= floor(a / 2) + 8; i++)
        for (let j = floor(b / 2) - 8; j <= floor(b / 2) + 8; j++) {
          const r = hypot(i + 0.5 - a / 2, j + 0.5 - b / 2)
          if (r > radius) continue
          const n = mobile
            ? r < 1.55
              ? 40
              : r < 2.9
                ? 20
                : r < 4
                  ? 12
                  : 6
            : r < 1.8
              ? 64
              : r < 2.9
                ? 32
                : r < 4.3
                  ? 16
                  : 8
          const key = i + ',' + j
          needed.add(key)
          if (cache.get(key)?.n !== n) queue.push({ key, i, j, n, r })
        }
      for (const [key, tile] of cache) if (!needed.has(key)) release(key, tile)
      queue.sort((x, y) => x.r - y.r)
    }
    const start = performance.now()
    while (queue.length) {
      const { key, i, j, n } = queue.shift()
      const mesh = land(i, j, n)
      if (cache.has(key)) release(key, cache.get(key))
      cache.set(key, { mesh, n })
      if (!cold && performance.now() - start >= 2) break
    }
  }
  function release(key, tile) {
    scene.remove(tile.mesh)
    tile.mesh.traverse((o) => o.geometry.dispose())
    cache.delete(key)
  }
  makeBridges(scene)
  return update
}
function makeBridges(scene) {
  let steel = new T.MeshStandardMaterial({ color: 0x99372b, metalness: 0.36, roughness: 0.57 }),
    base = new T.MeshStandardMaterial({ color: 0x485664 })
  let cube = new T.BoxGeometry(),
    dummy = new T.Object3D()
  for (let { x, z, w, y } of bridges) {
    let pieces = [],
      v = new V()
    function line(a, b, r, width = r) {
      dummy.position.copy(a).lerp(b, 0.5)
      dummy.scale.set(r, width, a.distanceTo(b))
      dummy.lookAt(b)
      dummy.updateMatrix()
      pieces.push(dummy.matrix.clone())
    }
    for (let s of [-1, 1]) {
      for (let k of [-1, 1]) line(new V(s * w, 0, k * 17), new V(s * w, 480, k * 17), 24, 20)
      for (let k of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          let a = s * ((i * w) / 9),
            b = s * (((i + 1) * w) / 9)
          line(new V(a, y - 6, k * 17), new V(b, y - 24, k * 17), 3.8)
          line(new V(a, y - 24, k * 17), new V(b, y - 6, k * 17), 3.8)
        }
        line(new V(0, y - 24, k * 17), new V(s * w, y - 24, k * 17), 4.6)
        line(new V(0, y + 14, k * 17), new V(s * w * 2, y + 14, k * 17), 2)
      }
      for (let h of [240, 335, 420, 465]) line(new V(s * w, h, -20), new V(s * w, h, 20), 16)
      for (let k of [-1, 1]) {
        let prev
        for (let i = 0; i <= 40; i++) {
          let p = new V((s * i * w) / 20, 225 + 235 * (1 - abs(i / 20 - 1)) ** 2, k * 15)
          if (prev) line(prev, p, 5)
          if (i % 2 === 0) line(new V(p.x, y, p.z), p, 2.4)
          prev = p
        }
      }
    }
    let m = new T.InstancedMesh(cube, steel, pieces.length)
    pieces.forEach((mat, i) => m.setMatrixAt(i, mat))
    m.position.set(x, 0, z)
    scene.add(m)
    let lamps = new T.InstancedMesh(cube, new T.MeshBasicMaterial({ color: 0xffb52a }), 42)
    for (let i = 0; i < 21; i++)
      for (let j = 0; j < 2; j++) {
        let X = (i - 10) * w * 0.14
        lamps.setMatrixAt(
          2 * i + j,
          new T.Matrix4().makeScale(4.1, 4, 4).setPosition(x + X, y + 16, z + (j ? 17 : -17)),
        )
      }
    scene.add(lamps)
    let deck = new T.Mesh(cube, base)
    deck.scale.set(10200, 17, 35)
    deck.position.set(x, y, z)
    scene.add(deck)
  }
}
