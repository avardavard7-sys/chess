import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const cache = new Map(),
  cube = new T.BoxGeometry(),
  m = new T.Matrix4(),
  q = new T.Quaternion(),
  p = new T.Vector3(),
  scale = new T.Vector3(),
  e = new T.Euler(),
  col = new T.Color()
export function batch() {
  let pos = [],
    normal = [],
    colors = [],
    indices = []
  function add(g, c, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    const a = g.attributes.position,
      b = g.attributes.normal,
      k = pos.length / 3
    m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), scale.set(w, h, d))
    col.set(c)
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(m)
      pos.push(p.x, p.y, p.z)
      p.fromBufferAttribute(b, i).transformDirection(m)
      normal.push(p.x, p.y, p.z)
      colors.push(col.r, col.g, col.b)
    }
    if (g.index) for (let i of g.index.array) indices.push(k + i)
    else for (let i = 0; i < a.count; i++) indices.push(k + i)
  }
  function build(parent, material) {
    let g = new T.BufferGeometry()
    for (let [n, a] of [
      ['position', pos],
      ['normal', normal],
      ['color', colors],
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(a, 3))
    g.setIndex(indices)
    let o = new T.Mesh(g, material)
    parent.add(o)
    return o
  }
  return { add, box: (...args) => add(cube, ...args), build }
}
const V = T.Vector3,
  PI = Math.PI,
  { sin, cos, abs, max, min } = Math
export function motor(r = false, paint = r ? 0xbbe921 : 0xff1612, lite = false) {
  const car = new T.Group(),
    body = batch(),
    trim = batch(),
    windows = batch(),
    lamps = batch(),
    matte = batch()
  const black = 0x101420,
    dk = 0x242630,
    iron = 0x8d939c,
    edge = 0xbfc3cf,
    red = 0xff1f0e,
    glass = 0x435263
  function plate(t, c, ...points) {
    let a = points.flatMap(([x, y, z]) => [x, y, z]),
      idx = []
    for (let i = 2; i < points.length; i++) idx.push(0, i - 1, i)
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    t.add(g, c, 0, 0, 0)
    g.dispose()
  }
  function line(t, c, a, b, w, h = w) {
    let d = new V().subVectors(new V(...b), new V(...a)),
      len = d.length(),
      n = new V(...a).addScaledVector(d, 0.5)
    let e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new V(0, 0, 1), d.normalize()),
    )
    t.box(c, n.x, n.y, n.z, w, h, len, e.x, e.y, e.z)
  }
  function box(t, c, x, y, z, w, h, d, rad = 0.035) {
    if (lite || rad <= 0.003) return t.box(c, x, y, z, w, h, d)
    let k = [w, h, d, rad].join('_')
    if (!cache.has(k)) cache.set(k, new RoundedBoxGeometry(w, h, d, 1, rad))
    t.add(cache.get(k), c, x, y, z)
  }
  function drum(t, c, x, y, z, rad, l, axis = 0, n = 20) {
    let k = 'dr' + n
    if (!cache.has(k)) cache.set(k, new T.CylinderGeometry(1, 1, 1, n))
    t.add(cache.get(k), c, x, y, z, rad, l, rad, axis === 0 ? PI / 2 : 0, 0, axis === 1 ? PI / 2 : 0)
  }
  function shell(t, c, rows, round = 0.06) {
    let last
    for (let [z, w, y, h, top = w - 0.038] of rows) {
      let pts = [
        [-w + 0.06, y],
        [-w, y + 0.061],
        [-w, h - round],
        [-top - 0.018, h - 0.016],
        [-top, h],
        [top, h],
        [top + 0.018, h - 0.016],
        [w, h - round],
        [w, y + 0.061],
        [w - 0.06, y],
      ].map(([x, Y]) => [x, Y, z])
      if (last)
        for (let i = 0; i < pts.length; i++) {
          let j = (i + 1) % pts.length
          plate(t, c, last[i], last[j], pts[j], pts[i])
        }
      if (!last) plate(t, c, ...pts.slice().reverse())
      last = pts
    }
    plate(t, c, ...last)
  }
  const axis = r ? 1.53 : 1.23,
    radius = r ? 0.522 : 0.305,
    w = r ? 1.021 : 0.825,
    track = r ? 1.077 : 0.756
  const bottom = r ? 0.59 : 0.266,
    belt = r ? 1.234 : 0.886,
    top = r ? 1.843 : 1.395,
    back = r ? 2.245 : 1.97
  const za = r ? -1.34 : -1.009,
    zb = r ? -0.494 : -0.386,
    zc = r ? 0.6 : 1.122,
    zd = r ? 1.56 : 1.835
  const gw = w - 0.05,
    rw = r ? 0.781 : 0.673
  if (!r) {
    shell(body, paint, [
      [-1.975, 0.74, 0.381, 0.67],
      [-1.908, 0.79, 0.289, 0.722],
      [-1.54, 0.82, 0.251, 0.79],
      [-0.98, w, 0.235, 0.854],
      [-0.39, w, 0.214, 0.873],
      [0.8, w, 0.214, 0.909],
      [1.59, 0.817, 0.24, 0.932],
      [1.89, 0.802, 0.271, 0.938],
      [1.977, 0.757, 0.337, 0.894],
    ])
  } else {
    shell(body, paint, [
      [-2.29, 0.79, 0.782, 0.963],
      [-2.114, 0.983, 0.635, 1.142],
      [-1.41, w, 0.615, 1.212],
      [-1.06, 0.99, 0.562, 1.25],
      [0.53, 0.94, 0.521, 1.216],
      [1.368, 1.086, 0.675, 1.244],
      [2.056, 1.031, 0.718, 1.244],
      [2.25, 0.965, 0.767, 1.156],
    ])
  }
  shell(
    matte,
    black,
    [
      [za, gw, belt - 0.055, belt + 0.024],
      [zb, rw + 0.021, belt - 0.109, top - 0.034, rw],
      [zc, rw + 0.023, belt - 0.109, top - 0.035, rw],
      [zd, gw, belt - 0.045, belt + 0.053],
    ],
    0.016,
  )
  shell(
    body,
    paint,
    [
      [zb - 0.05, rw - 0.031, top - 0.059, top - 0.018],
      [zb + 0.09, rw + 0.016, top - 0.063, top + 0.008],
      [0.23, rw + 0.026, top - 0.068, top + 0.03],
      [zc - 0.103, rw + 0.019, top - 0.055, top + 0.007],
      [zc + 0.037, rw - 0.015, top - 0.061, top - 0.017],
    ],
    0.022,
  )
  function pane(pts, b = 0.014) {
    plate(windows, glass, ...pts)
    for (let i = 0; i < pts.length; i++) line(trim, black, pts[i], pts[(i + 1) % pts.length], b)
  }
  const front = [
    [-gw + 0.027, belt + 0.02, za - 0.022],
    [gw - 0.027, belt + 0.02, za - 0.022],
    [rw - 0.003, top - 0.053, zb - 0.03],
    [-rw + 0.003, top - 0.053, zb - 0.03],
  ]
  const rear = [
    [-rw + 0.025, top - 0.052, zc + 0.035],
    [rw - 0.025, top - 0.052, zc + 0.035],
    [gw - 0.052, belt + 0.081, zd + 0.012],
    [-gw + 0.052, belt + 0.081, zd + 0.012],
  ]
  pane(front, 0.034)
  pane(rear, 0.037)
  let delta = top - belt
  for (let side of [-1, 1]) {
    const s = side
    let Y = (y) => s * (gw + 0.032 - ((y - belt) / delta) * (gw - rw + 0.022))
    function sidePt(z, y) {
      return [Y(y), y, z]
    }
    let y0 = belt + 0.016,
      y1 = top - 0.066
    if (!r) {
      pane([
        sidePt(za + 0.043, y0),
        sidePt(0.186, y0 + 0.011),
        sidePt(0.164, y1),
        sidePt(zb + 0.017, y1),
      ])
      pane([sidePt(0.246, y0 + 0.012), sidePt(1.039, y0 + 0.041), sidePt(0.899, y1), sidePt(0.23, y1)])
      pane([
        sidePt(1.091, y0 + 0.044),
        sidePt(1.524, y0 + 0.053),
        sidePt(1.141, y1 - 0.014),
        sidePt(0.956, y1),
      ])
      plate(
        body,
        paint,
        sidePt(1.155, y1),
        [s * (rw + 0.009), top - 0.03, zc + 0.016],
        [s * (gw - 0.02), belt + 0.062, zd + 0.042],
        sidePt(1.545, y0 + 0.054),
      )
      line(trim, black, sidePt(0.215, y0), sidePt(0.196, y1), 0.054)
      for (let i = 0; i < 4; i++)
        line(
          trim,
          black,
          sidePt(1.47 + 0.056 * i, y0 + 0.095),
          sidePt(1.505 + 0.056 * i, y0 + 0.054),
          0.012,
        )
    } else {
      pane([sidePt(za + 0.07, y0), sidePt(0.345, y0), sidePt(0.319, y1), sidePt(zb + 0.025, y1)])
      plate(body, paint, sidePt(0.39, y0), sidePt(zd, y0), sidePt(zc, y1), sidePt(0.36, y1))
      for (let j = 0; j < 3; j++)
        line(
          trim,
          black,
          sidePt(0.54 + 0.15 * j, y0 + 0.093),
          sidePt(0.41 + 0.15 * j, y1 - 0.081),
          0.066,
        )
    }
    line(body, paint, [s * gw, belt, za - 0.038], [s * rw, top - 0.005, zb - 0.029], 0.061)
    line(
      body,
      paint,
      [s * (rw + 0.019), top - 0.051, zc],
      [s * (gw + 0.003), belt + 0.042, zd + 0.026],
      r ? 0.089 : 0.078,
    )
    line(trim, black, [s * (rw + 0.019), top - 0.019, zb], [s * (rw + 0.021), top - 0.019, zc], 0.016)
    for (let z of r ? [-0.815, 0.43] : [-0.88, 0.214, 1.02]) {
      line(
        trim,
        dk,
        [s * (w + 0.003), belt - 0.037, z],
        [s * (w + 0.003), bottom + 0.036, z - 0.048],
        0.009,
      )
    }
    for (let z of r ? [0.284] : [0.067, 0.864]) {
      box(trim, black, s * (w + 0.008), belt - 0.112, z, 0.046, 0.056, 0.183, 0.013)
      box(trim, iron, s * (w + 0.033), belt - 0.114, z, 0.007, 0.012, 0.107)
    }
    box(trim, black, s * w, bottom + 0.005, 0, 0.069, 0.084, r ? 1.98 : 1.75)
    box(trim, dk, s * w, belt - 0.304, 0, 0.038, r ? 0.11 : 0.048, r ? 1.91 : 1.8)
    line(trim, black, [s * gw, y0 + 0.042, za + 0.211], [s * (w + 0.157), y0 + 0.106, za + 0.18], 0.045)
    box(trim, black, s * (w + 0.136), y0 + 0.118, za + 0.21, 0.218, 0.122, 0.104)
    box(windows, iron, s * (w + 0.146), y0 + 0.121, za + 0.266, 0.166, 0.085, 0.009)
    for (let sign of [-1, 1]) {
      let z = sign * axis,
        rad = radius + (r ? 0.105 : 0.052),
        x = s * (track + (r ? 0.22 : 0.087))
      drum(matte, 0x08090b, s * (w - 0.019), radius, z, rad, 0.054, 1, lite ? 14 : 32)
      for (let i = 0, n = lite ? 9 : 23; i < n; i++) {
        let pt = (t, o, offset) => [o, radius + cos(t) * offset, z + sin(t) * offset]
        let t = -1.74 + (3.48 * i) / n,
          f = t + 3.48 / n
        plate(
          r ? trim : body,
          r ? 0x232329 : paint,
          pt(t, x, rad),
          pt(f, x, rad),
          pt(f, s * (w - 0.084), rad + 0.048),
          pt(t, s * (w - 0.084), rad + 0.048),
        )
        line(trim, r ? black : 0x49202a, pt(t, x, rad), pt(f, x, rad), r ? 0.059 : 0.017)
      }
      if (r) {
        line(trim, iron, [s * 0.34, 0.71, z], [s * 1, 0.46, z], 0.107)
        line(trim, 0xffaf12, [s * 0.77, 1.036, z], [s * 1, 0.502, z], 0.083)
        box(trim, black, s * 1.049, 0.533, z + 0.501, 0.401, 0.64, 0.05)
      }
    }
  }
  if (r) {
    for (let s of [-1, 1]) {
      box(trim, black, s * 0.212, 1.227, -1.759, 0.272, 0.029, 0.768)
      box(trim, black, s * 0.212, 1.251, 1.779, 0.272, 0.029, 0.57)
      box(trim, black, s * 0.212, top + 0.033, 0.01, 0.259, 0.029, 1.08)
      line(trim, black, [s * 0.714, 1.187, 2.042], [s * 0.731, 1.607, 2.152], 0.072)
      line(trim, iron, [s * 0.837, 1.217, 0.764], [s * 0.914, 1.159, 2.14], 0.069)
      line(trim, iron, [s * 0.704, 1.72, 0.563], [s * 0.914, 1.159, 2.14], 0.066)
      line(trim, black, [s * 0.994, 0.651, 2.2], [s * 1.04, 1.52, 2.23], 0.022)
      box(trim, black, s * 1.14, 1.578, 2.173, 0.04, 0.206, 0.349)
      box(trim, black, s * 0.723, 1.828, 0.048, 0.057, 0.103, 1.16)
    }
    box(trim, dk, 0, 1.574, 2.178, 2.286, 0.071, 0.304)
    for (let j = -2; j <= 2; j++)
      box(trim, black, 0, 1.546 + j * 0.084, 1.065 - j * 0.139, 1.467, 0.035, 0.124)
    box(trim, black, 0, 1.923, -0.304, 1.501, 0.089, 0.149)
    for (let x of [-0.543, -0.179, 0.179, 0.543]) {
      drum(trim, dk, x, 2.07, -0.324, 0.164, 0.176)
      drum(lamps, 0xffedb5, x, 2.07, -0.417, 0.138, 0.019)
      drum(trim, black, x, 2.07, -0.23, 0.11, 0.018)
    }
    drum(matte, 0x17181b, 0, 1.559, 0.84, 0.466, 0.247, 2)
    drum(trim, iron, 0, 1.693, 0.84, 0.265, 0.028, 2)
    for (let z of [-axis, axis]) drum(trim, dk, 0, 0.493, z, 0.114, 2.16, 1)
    box(trim, black, 0, 0.952, 2.244, 1.948, 0.271, 0.104)
    box(trim, black, 0, 0.987, -2.242, 1.805, 0.228, 0.112)
    box(trim, dk, 0, 0.611, 2.154, 1.584, 0.187, 0.19)
    for (let i = -3; i <= 3; i++) box(trim, black, i * 0.164, 0.551, 2.216, 0.048, 0.173, 0.215)
    for (let s of [-1, 1]) {
      drum(trim, iron, s * 0.723, 0.633, 2.21, 0.094, 0.341)
      drum(matte, black, s * 0.723, 0.633, 2.389, 0.076, 0.013)
      box(lamps, red, s * 0.587, 1.006, 2.303, 0.727, 0.048, 0.03)
      box(lamps, red, s * 0.587, 0.898, 2.303, 0.727, 0.027, 0.03)
      box(lamps, red, s * 0.934, 0.948, 2.303, 0.034, 0.11, 0.03)
      box(lamps, 0xffeacc, s * 0.644, 1.017, -2.31, 0.379, 0.11, 0.044)
    }
  } else {
    box(trim, dk, 0, 0.328, 1.958, 1.65, 0.189, 0.162, 0.039)
    box(trim, black, 0, 0.387, 2.039, 1.587, 0.029, 0.03)
    box(trim, dk, 0, 0.32, -1.96, 1.653, 0.184, 0.171)
    box(trim, black, 0, 0.542, -1.963, 1.496, 0.217, 0.08)
    for (let j = 0; j < 4; j++) box(trim, 0x424447, 0, 0.487 + j * 0.043, -2.011, 0.721, 0.016, 0.016)
    box(trim, black, 0, 0.615, 1.967, 1.531, 0.248, 0.062)
    box(trim, 0x22242b, 0, 0.821, 1.969, 0.448, 0.052, 0.024)
    box(trim, iron, 0, 0.823, 1.985, 0.089, 0.026, 0.006)
    for (let s of [-1, 1]) {
      box(lamps, 0xfff5d5, s * 0.545, 0.56, -2.014, 0.325, 0.172, 0.041)
      box(lamps, 0xff8d14, s * 0.743, 0.566, -2.005, 0.086, 0.164, 0.048)
      box(lamps, 0xff6010, s * 0.705, 0.669, 2.005, 0.096, 0.074, 0.024)
      box(lamps, red, s * 0.505, 0.664, 2.005, 0.267, 0.076, 0.024)
      box(lamps, 0xd41c0b, s * 0.635, 0.568, 2.005, 0.222, 0.063, 0.024)
      box(lamps, 0xdde1de, s * 0.442, 0.568, 2.005, 0.124, 0.062, 0.024)
      for (let j = 0; j < 6; j++)
        box(trim, 0x4b1413, s * (0.385 + j * 0.067), 0.625, 2.019, 0.006, 0.173, 0.009)
      line(trim, black, [s * 0.681, 0.869, 1.942], [s * 0.675, 0.426, 1.982], 0.012)
      line(trim, black, [s * 0.714, 0.851, -1.009], [s * 0.631, 0.714, -1.912], 0.012)
      box(trim, dk, s * 0.719, 0.235, 1.588, 0.208, 0.238, 0.053)
    }
    drum(trim, iron, -0.566, 0.204, 1.936, 0.045, 0.221)
    drum(matte, black, -0.566, 0.204, 2.053, 0.037, 0.014)
    for (let j = 1; j <= 7; j++) {
      let f = j * 0.121,
        y = (top - 0.052) * (1 - f) + (belt + 0.081) * f,
        z = (zc + 0.035) * (1 - f) + (zd + 0.012) * f
      line(trim, 0x53413b, [-0.624, y, z + 0.006], [0.624, y, z + 0.006], 0.004)
    }
    line(trim, black, [0.033, 0.958, 1.89], [-0.429, 1.113, 1.638], 0.016)
    line(trim, black, [-0.51, 1.136, 1.603], [-0.1, 1.169, 1.55], 0.019)
  }
  let mat = (metalness, roughness) =>
    new T.MeshStandardMaterial({ vertexColors: true, metalness, roughness, side: T.DoubleSide })
  let coat = mat(0.26, 0.225)
  coat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float edgeGlow=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 outgoingLight+=edgeGlow*vec3(.4,.285,.162);
 #include <opaque_fragment>`,
    )
  }
  for (let [set, m, name] of [
    [body, coat, 'Body'],
    [trim, mat(0.35, 0.406), 'Trim'],
    [matte, mat(0.08, 0.79), 'Rubber'],
    [windows, mat(0.65, 0.134), 'Glass'],
    [
      lamps,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
      'lights',
    ],
  ]) {
    let o = set.build(car, m)
    o.name = name
    o.castShadow = true
  }
  const wheels = batch(),
    R = radius,
    xw = r ? 0.42 : 0.201,
    steps = lite ? 16 : 36
  for (let s of [-1, 1]) {
    let x = track * s,
      outer = x + s * xw * 0.5
    drum(wheels, 0x131417, x, 0, 0, R, xw, 1, steps)
    drum(wheels, 0x202025, outer, 0, 0, R * 0.895, 0.014, 1, steps)
    drum(wheels, r ? 0xb08945 : 0xc4c6cb, outer + s * 0.014, 0, 0, R * 0.627, 0.021, 1, steps)
    drum(wheels, dk, outer + s * 0.024, 0, 0, R * 0.521, 0.015, 1, steps)
    drum(wheels, iron, outer + s * 0.042, 0, 0, R * 0.239, 0.015, 1)
    for (let i = 0, n = r ? 6 : 12; i < n; i++) {
      let y = cos((i * PI * 2) / n),
        z = sin((i * PI * 2) / n)
      if (r)
        line(
          wheels,
          0x97723f,
          [outer + s * 0.049, y * 0.065, z * 0.065],
          [outer + s * 0.049, y * 0.287, z * 0.287],
          0.055,
        )
      else drum(wheels, 0xb6b9b7, outer + s * 0.032, y * 0.108, z * 0.108, 0.042, 0.014, 1, 8)
    }
    if (!lite) {
      for (let i = 0; i < 4; i++)
        drum(
          wheels,
          0x5d5f63,
          outer + s * 0.055,
          cos((i * PI) / 2) * 0.046,
          sin((i * PI) / 2) * 0.046,
          0.013,
          0.019,
          1,
          8,
        )
      for (let i = 0; i < 42; i++)
        wheels.box(
          0x17171b,
          x,
          cos(i * 0.1496) * R,
          sin(i * 0.1496) * R,
          xw * 0.93,
          r ? 0.03 : 0.011,
          r ? 0.055 : 0.033,
          i * 0.1496,
        )
    }
  }
  let f = wheels.build(car, mat(0.13, 0.61))
  f.name = 'front'
  f.position.set(0, R, -axis)
  f.castShadow = true
  let b = f.clone()
  b.name = 'rear'
  b.position.z = axis
  car.add(b)
  return car
}
