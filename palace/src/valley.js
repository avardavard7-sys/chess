import * as T from 'three'
import { batch } from './motor.js'
import { SIZE, STEP, FINISH, random } from './road.js'
import { trees, noise, sky, canvas, vertexShader, fragmentShader } from './weather.js'
export function valley(scene, g) {
  const { r, wide, center, height, level, section, lake } = g
  let previous = null,
    chunks = new Map(),
    grain = noise(),
    canopy = trees()
  let solid = new T.MeshLambertMaterial({ vertexColors: true }),
    lum = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  let woods = new T.MeshLambertMaterial({
    map: canopy,
    alphaTest: 0.31,
    side: T.DoubleSide,
    vertexColors: true,
  })
  let hemi = new T.HemisphereLight(),
    sun = new T.DirectionalLight()
  sun.position.set(55, 44, -80)
  scene.add(sun, hemi, sun.target)
  Object.assign(sun.shadow.camera, { near: 1, far: 240, left: -41, right: 41, top: 41, bottom: -41 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.011
  sun.shadow.radius = 3

  let rut = canvas(512, 512, (c, w, h) => {
    let rnd = random(9172)
    c.fillStyle = '#000'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 26; i++) {
      let x = rnd() * w,
        y = rnd() * h,
        a = rnd() * 6.28
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 24; j++) {
        a += (rnd() - 0.5) * 1.33
        x += Math.cos(a) * 5
        y += Math.sin(a) * 5
        c.lineTo(x, y)
      }
      c.lineWidth = 0.46 + rnd() * 1.26
      c.strokeStyle = '#e6e6e6'
      c.stroke()
    }
    let img = c.getImageData(0, 0, w, h),
      p = img.data
    for (let k = 0; k < p.length; k += 4) {
      p[k + 1] = 128 + ((p[k - 4] || 0) - (p[k + 4] || 0)) * 0.52
      p[k + 2] = 128 + ((p[k - 2048] || 0) - (p[k + 2048] || 0)) * 0.52
    }
    c.putImageData(img, 0, 0)
  })
  rut.wrapS = rut.wrapT = T.RepeatWrapping
  rut.colorSpace = T.NoColorSpace
  let uniforms = {
    rut: { value: rut },
    clock: { value: 0 },
    grain: { value: grain },
    race: { value: +r },
    wet: { value: r ? 1 : 0 },
    vehicle: { value: new T.Vector3() },
    fogTint: { value: new T.Vector3() },
    night: { value: 0 },
    edge: { value: wide },
  }
  let shade = new T.ShadowMaterial({
    opacity: 0.45,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  let floor = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide })
  let dome = new T.Mesh(
    new T.SphereGeometry(620, 56, 24),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false }),
  )
  scene.add(dome)
  const orb = canvas(96, 96, (c) => {
    let f = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (let [s, k] of [
      [0, 1],
      [0.065, 0.88],
      [0.23, 0.36],
      [0.5, 0.115],
      [1, 0],
    ])
      f.addColorStop(s, 'rgba(255,255,255,' + k + ')')
    c.fillStyle = f
    c.fillRect(0, 0, 96, 96)
  })
  const lamp = new T.SpriteMaterial({
    map: orb,
    color: 0xffae48,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const blue = lamp.clone()
  blue.color.set(0x39faff)
  let skybox, env
  function change(night, wet) {
    uniforms.wet.value = +wet
    if (skybox && uniforms.night.value === +night) return
    uniforms.night.value = +night
    let fog = night ? 0x293959 : r ? 0xb59884 : 0xc7ad94
    scene.fog = new T.FogExp2(fog, r ? 0.0051 : 0.0076)
    let c = new T.Color(fog).convertLinearToSRGB()
    uniforms.fogTint.value.set(c.r, c.g, c.b)
    hemi.color.set(night ? 0x91afff : 0xfff5ef)
    hemi.groundColor.set(night ? 0x655577 : 0x9c897c)
    hemi.intensity = night ? 1.05 : 2.33
    sun.color.set(night ? 0x82bbff : 0xffd39c)
    sun.intensity = night ? 1.1 : 3.14
    skybox?.dispose()
    env?.dispose()
    skybox = sky(night, r, grain)
    skybox.mapping = T.UVMapping
    dome.material.map = skybox
    dome.material.needsUpdate = true
    env = canvas(512, 256, (ctx) => ctx.drawImage(skybox.image, 0, 0, 512, 256))
    env.mapping = T.EquirectangularReflectionMapping
    scene.environment = env
    scene.environmentIntensity = night ? 0.91 : 1.23
  }
  let rock = new T.DodecahedronGeometry(1, 0),
    post = new T.CylinderGeometry(0.1, 0.13, 1, 6)
  function create(idx, col = 0) {
    let group = new T.Group(),
      start = idx * SIZE,
      rnd = random(idx + 2051 + col * 108267),
      obs = [],
      props = batch(),
      light = batch()
    const vertex = [],
      track = [],
      indices = [],
      cols = r
        ? [
            -245, -130, -91, -65, -41, -30, -21, -14, -11, -8, -6, -5, 0, 5, 6, 8, 11, 14, 21, 30, 41,
            65, 91, 130, 245,
          ]
        : Array.from({ length: 65 }, (_, i) => col * 256 - 128 + i * 4)
    for (let j = 0; j <= 32; j++) {
      let d = start + j * 3
      for (let i = 0; i < cols.length; i++) {
        let u = cols[i],
          o = vertex.length / 3
        vertex.push(center(d) + u, height(u, d), -d)
        track.push(u, r ? 0 : g.pond(u, d))
        if (j * i > 0)
          indices.push(o - cols.length - 1, o - cols.length, o, o - cols.length - 1, o, o - 1)
      }
    }
    function geometry(p, index, uv, key) {
      let geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      geo.setAttribute(key, new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(index)
      return geo
    }
    let lane = new T.Mesh(geometry(vertex, indices, track, 'track'), floor)
    lane.layers.enable(1)
    group.add(lane)
    let contact = new T.Mesh(lane.geometry, shade)
    contact.receiveShadow = true
    contact.name = 'receiver'
    group.add(contact)
    function block(u, d, x, z) {
      obs.push({ u, d, x, z })
    }
    function glow(x, y, z, m, w) {
      let s = new T.Sprite(m)
      s.scale.set(w, w, 1)
      s.position.set(x, y, z)
      group.add(s)
    }
    let pv = [],
      pi = [],
      pu = [],
      pc = []
    function tree(u, d, h, type) {
      let x = center(d) + u,
        y = height(u, d) - (type === 3 ? 0.065 : 0.25),
        z = -d,
        w = h * (type === 3 ? 0.58 : 0.35),
        tint = 0.61 + rnd() * 0.62
      if (type !== 3 && (!r || Math.abs(u) < 32)) block(u, d, 0.18, 0.23)
      for (let j = 0; j < (!r || Math.abs(u) < 37 ? 2 : 1); j++) {
        let i = pv.length / 3,
          dx = j ? 0.37 * w : w,
          dz = j ? 0.96 * w : 0.13 * w
        pv.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dx, y + h, z + dz, x - dx, y + h, z - dz)
        let t = type * 0.25
        pu.push(t + 0.002, 0, t + 0.248, 0, t + 0.248, 1, t + 0.002, 1)
        pi.push(i, i + 1, i + 2, i, i + 2, i + 3)
        for (let k = 0; k < 4; k++) {
          let f = k < 2 ? 0.36 * tint : tint
          pc.push(f, f, f)
        }
      }
    }
    let town = !r && !col && section(start) >= 5 && section(start) < 18
    for (let j = 0; j < (r ? 79 : col ? 48 : 97); j++) {
      let d = start + rnd() * SIZE,
        u = (rnd() < 0.5 ? -1 : 1) * (wide + 3 + rnd() * 104)
      if (col) u = col * 256 - 127 + rnd() * 254
      if ((!r && (g.pond(u, d) < 1.09 || g.trail(u, d) < 5)) || (town && Math.abs(u) < 31)) continue
      if (r && Math.abs(u) < 21) continue
      tree(u, d, 5 + rnd() * 14, r || rnd() < 0.45 ? 0 : rnd() < 0.6 ? 1 : 2)
    }
    for (let i = 0; i < (col ? 89 : 191); i++) {
      let d = start + rnd() * SIZE,
        u = (rnd() < 0.5 ? -1 : 1) * (wide + 0.76 + rnd() ** 2 * 10)
      if (!r && (col || i % 3 === 0)) u = col * 256 - 127 + rnd() * 254
      if (!r && (g.pond(u, d) < 1.03 || g.trail(u, d) < 3 || Math.abs(u) < wide + 0.25)) continue
      tree(u, d, 0.31 + rnd() * 0.6, 3)
    }
    let fg = geometry(pv, pi, pu, 'uv')
    fg.setAttribute('color', new T.Float32BufferAttribute(pc, 3))
    fg.computeVertexNormals()
    let grove = new T.Mesh(fg, woods)
    grove.castShadow = true
    group.add(grove)
    function beam(c, x1, y1, z1, x2, y2, z2, t) {
      let q = new T.Vector3(x2 - x1, y2 - y1, z2 - z1),
        len = q.length()
      let e = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), q.normalize()),
      )
      props.box(c, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, t, t, len, e.x, e.y, e.z)
    }
    if (!col) {
      for (let j = 0; j < 3; j++) {
        let d = start + 16 + 32 * j,
          x = center(d) - wide - 2.1,
          y = height(-wide - 2.1, d),
          z = -d
        if (!r) {
          block(-wide - 2.1, d, 0.14, 0.14)
          props.add(post, 0x554232, x, y + 3.65, z, 1, 7.65, 1)
          props.box(0x4a3832, x, y + 6.55, z, 2.1, 0.125, 0.16)
          beam(0x403b3a, x, y + 5.41, z, x + 1.77, y + 6.17, z, 0.084)
          light.box(0xffedac, x + 1.78, y + 6.14, z, 0.57, 0.113, 0.296)
          glow(x + 1.8, y + 6.06, z + 0.2, lamp, 3.54)
          for (let n = -1; n <= 1; n++) {
            let v = x + n * 0.84,
              Y = y + 6.78
            props.box(0x24252b, v, Y - 0.14, z, 0.117, 0.35, 0.12)
            for (let k = 1; k <= 4; k++) {
              let D = d + k * 8,
                X = center(D) - wide - 2.1 + n * 0.84,
                H = height(-wide - 2.1, D) + 6.78 - 0.64 * Math.sin(k * 0.785398)
              beam(0x17151a, v, Y, z - 8 * (k - 1), X, H, -D, 0.031)
              v = X
              Y = H
            }
          }
        }
        if (town)
          for (let a of [-1, 1]) {
            let u = a * (15.6 + rnd() * 3),
              xx = center(d) + u,
              h = height(u, d),
              t = section(start) > 12 ? 2 : 1
            block(u, d, 5.36, 5.41)
            props.box(
              [0x985445, 0x80928e, 0xbe915c, 0x896f58][(rnd() * 4) | 0],
              xx,
              h + 1.7 * t - 0.35,
              z,
              10.6,
              3.4 * t + 0.7,
              10.8,
            )
            let roof = new T.CylinderGeometry(1, 1, 1, 3, 1, false, 0)
            props.add(roof, 0x704734, xx, h + 3.4 * t + 0.74, z, 6.12, 10.88, 1.62, -Math.PI / 2)
            roof.dispose()
            for (let k of [-1, 1])
              props.box(0x40454c, xx + 2.85 * k, h + 3.4 * t + 1.21, z, 6.71, 0.36, 12, 0, 0, -0.47 * k)
            for (let n = 0; n < t * 12; n++) {
              let H = h + 0.264 * n
              props.box(0x76513b, xx - a * 5.324, H, z, 0.071, 0.033, 10.81)
              props.box(0x775340, xx, H, z + 5.409, 10.53, 0.034, 0.044)
            }
            for (let n of [-1, 1])
              props.box(0x47352b, xx + 5.24 * n, h + 1.67 * t, z + 5.396, 0.183, 3.43 * t, 0.165)
            for (let i = -2; i <= 2; i++)
              props.box(0x594432, xx - a * 7, h + 0.69, z + i * 3, 0.14, 1.45, 0.14)
            for (let k of [0.54, 1.12]) props.box(0x926043, xx - a * 7, h + k, z, 0.12, 0.135, 12)
            block(u - 7 * a, d, 0.11, 6)
            for (let k = 0; k < t; k++)
              for (let m = -1; m <= 1; m++) {
                let Y = h + 1.69 + 3.34 * k,
                  Z = z + m * 3.27
                {
                  props.box(0xfae8bf, xx - a * 5.35, Y, Z, 0.19, 2.12, 1.62)
                  light.box(rnd() < 0.6 ? 0xffca77 : 0x4b535c, xx - a * 5.47, Y, Z, 0.06, 1.82, 1.36)
                  props.box(0x62523f, xx - a * 5.53, Y, Z, 0.05, 1.98, 0.087)
                  props.box(0xe2cfb1, xx + m * 3.24, Y, z + 5.46, 1.76, 1.97, 0.14)
                  light.box(
                    rnd() < 0.53 ? 0xffcb71 : 0x5b636b,
                    xx + m * 3.24,
                    Y,
                    z + 5.56,
                    1.52,
                    1.69,
                    0.05,
                  )
                  props.box(0x564432, xx + m * 3.24, Y, z + 5.625, 0.079, 1.84, 0.08)
                  props.box(0x564432, xx + m * 3.24, Y + 0.324, z + 5.62, 1.63, 0.065, 0.08)
                  props.box(0x493825, xx + m * 3.24, Y - 0.986, z + 5.596, 1.97, 0.123, 0.49)
                  props.box(0x564432, xx - a * 5.53, Y + 0.347, Z, 0.05, 0.078, 1.57)
                }
              }
            props.box(0x47362d, xx + 2, h + 3.4 * t + 2.26, z - 2, 0.82, 2.83, 0.86)
          }
      }
      for (let j = 0; j < 12; j++) {
        let d = start + j * 8
        if ((lake(d) && section(d) !== 1 && section(d) !== 4 && section(d) !== 44) || r) {
          let a = lake(d) ? -1 : j % 2 ? -1 : 1,
            u = a * (wide + 1.17),
            x = center(d) + u,
            y = height(u, d)
          props.box(0x4b4037, x, y + 0.49, -d, 0.122, 0.98, 0.127)
          light.box(r ? 0xffb941 : 0xffeed7, x, y + 0.85, -d + 0.07, 0.155, 0.144, 0.035)
          if (lake(d)) {
            beam(0x9b978c, x, y + 0.68, -d, center(d + 8) + u, height(u, d + 8) + 0.68, -d - 8, 0.21)
            block(u, d + 4, 0.14, 4)
          }
        }
        if ((r || !town) && !(!r && g.trail(d, d) < 8)) {
          let u = (rnd() > 0.5 || lake(d) ? 1 : -1) * (wide + 4 + rnd() * 38),
            s = 0.7 + rnd() * (r ? 4 : 1.28)
          props.add(
            rock,
            rnd() < 0.5 ? 0x625850 : 0x857362,
            center(d) + u,
            height(u, d),
            -d,
            s,
            s * 0.81,
            s * 0.93,
            0.2,
            rnd() * 6,
          )
          block(u, d, s * 0.83, s * 0.83)
        }
      }
    }
    if (!r) {
      // Haysheds, rolled straw, and rock outcrops outside the motorway.
      for (let j = 0; j < 11; j++) {
        let d = start + 6 + rnd() * 82,
          u = 256 * col + (rnd() - 0.5) * 236
        if (g.pond(u, d) < 1.17 || Math.abs(u) < 35 || g.trail(u, d) < 7) continue
        let x = center(d) + u,
          y = height(u, d),
          z = -d
        if (j === 1 && idx % 3 === 0) {
          props.box(0x894d32, x, y + 1.5, z, 9, 4.8, 13)
          for (let a of [-1, 1])
            props.box(0x524a48, x + 2.42 * a, y + 4.91, z, 5.44, 0.29, 13.74, 0, 0, -a * 0.44)
          props.box(0x713420, x, y + 4.12, z, 5.1, 1.8, 12.97)
          props.box(0x322824, x, y + 1.83, z + 6.51, 4.04, 3.7, 0.17)
          block(u, d, 4.5, 6.5)
        } else if (idx % 3 === 2 || idx % 3 === -1) {
          props.add(rock, 0x766e60, x, y - 0.14, z, 1.79, 1.694, 1.8, 0.1, rnd() * 6)
          block(u, d, 1.38, 1.29)
        } else {
          props.add(post, 0xb98944, x, y + 0.694, z, 7.5, 1.61, 7.5, Math.PI / 2)
          block(u, d, 0.69, 0.77)
        }
      }
    }
    for (
      let d = Math.max(STEP, Math.ceil(start / STEP) * STEP);
      r && d < start + SIZE && d <= FINISH;
      d += STEP
    ) {
      let x = center(d),
        y = level(d),
        t = d === FINISH ? 0xffda4a : d % 1200 ? 0x4ffaff : 0xff428a
      for (let k of [-1, 1]) {
        props.box(0x20262e, x + k * 7.83, y + 3.68, -d, 0.45, 7.36, 0.57)
        block(k * 7.83, d, 0.28, 0.32)
        light.box(t, x + k * 7.63, y + 3.65, 0.34 - d, 0.18, 7.3, 0.2)
        for (let m = 0; m < 4; m++) glow(x + k * 7.63, y + 0.82 + m * 1.96, 0.6 - d, blue, 4.3)
      }
      props.box(0x1a1c22, x, y + 7.4, -d, 16.02, 0.98, 0.64)
      light.box(t, x, y + 6.89, 0.36 - d, 15.6, 0.148, 0.11)
      for (let j = -8; j <= 8; j++)
        light.box(0xf9ecdf, x + j * 0.85, y + 7.34 + 0.212 * (j % 2), 0.34 - d, 0.44, 0.42, 0.08)
    }
    props.build(group, solid).castShadow = true
    light.build(group, lum)
    scene.add(group)
    chunks.set(idx + ',' + col, { group, obs, idx, col })
  }
  function drop(i) {
    let { group } = chunks.get(i)
    scene.remove(group)
    group.children.forEach((o) => {
      if (o.isMesh && o.name !== 'receiver') o.geometry.dispose()
    })
    chunks.delete(i)
  }
  function update(low) {
    let f = Math.floor(g.d / SIZE),
      h = r ? 0 : Math.floor((g.u + 128) / 256),
      stamp = [f, h, low].join('/')
    if (previous !== stamp) {
      previous = stamp
      let wanted = new Map()
      for (let i = r ? f - 1 : f - (low ? 2 : 3); i <= f + (low ? 3 : 4); i++)
        for (let j = r ? 0 : h - 1; j <= (r ? 0 : h + 1); j++) wanted.set(i + ',' + j, [i, j])
      for (let key of chunks.keys()) if (!wanted.has(key)) drop(key)
      for (let [k, [i, j]] of wanted) if (!chunks.has(k)) create(i, j)
      g.obstacles = [...wanted.keys()].flatMap((k) => chunks.get(k).obs)
    }
    uniforms.vehicle.value.set(center(g.d) + g.u, g.d, g.yaw)
    uniforms.clock.value = g.time
    sun.castShadow = !low
    sun.target.position.set(center(g.d) + g.u, height(g.u, g.d), -g.d)
    sun.position.copy(sun.target.position)
    sun.position.x += 34
    sun.position.y += 47
    sun.position.z -= 83
    for (let { group, idx, col } of chunks.values()) {
      const dist = Math.hypot(
        Math.max(0, Math.abs(col * 256 - g.u) - 128),
        Math.max(0, Math.abs(idx * SIZE + 48 - g.d) - 48),
      )
      group.visible = dist < (r ? 395 : low ? 206 : 286)
      group.children[1].visible = !low && dist < 65
      for (let i = 2; i < group.children.length; i++) {
        let o = group.children[i]
        o.visible = dist < (r ? 309 : low ? 159 : 223)
        if (o.isMesh && o.material !== lum) o.castShadow = !low && dist < 70
      }
    }
  }
  return {
    change,
    update,
    dome,
    chunks,
    dispose() {
      for (let i of chunks.keys()) drop(i)
      sun.shadow.dispose()
      for (let m of [
        rut,
        shade,
        rock,
        post,
        solid,
        lum,
        woods,
        canopy,
        grain,
        orb,
        skybox,
        env,
        blue,
        lamp,
        floor,
      ])
        m?.dispose()
    },
  }
}
