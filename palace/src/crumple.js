import * as T from 'three'
const { sin, cos, min, max, abs } = Math
// Store clean local positions only on the player's car. Recalculate on impact or repair.
export function crashFX(scene, car, sim, smokeMap) {
  let parts = car.children
    .filter((o) => o.isMesh && !['front', 'rear'].includes(o.name))
    .map((o) => [o.geometry.attributes.position, o.geometry.attributes.position.array.slice()])
  let signature = ''
  let sparks = new T.BufferGeometry(),
    smoke = new T.BufferGeometry(),
    positions = new Float32Array(96 * 3),
    fog = new Float32Array(24 * 3)
  sparks.setAttribute('position', new T.BufferAttribute(positions, 3))
  smoke.setAttribute('position', new T.BufferAttribute(fog, 3))
  let debris = new T.LineSegments(
    sparks,
    new T.LineBasicMaterial({
      color: 0xffac4b,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  let fumes = new T.Points(
    smoke,
    new T.PointsMaterial({
      map: smokeMap,
      color: 0x9a938c,
      transparent: true,
      size: 1.47,
      opacity: 0.49,
      depthWrite: false,
    }),
  )
  debris.frustumCulled = fumes.frustumCulled = false
  scene.add(debris, fumes)
  return () => {
    let key = sim.dents.join()
    if (key !== signature) {
      signature = key
      let [front, back, left, right] = sim.dents
      for (let [attr, clean] of parts) {
        for (let i = 0; i < clean.length; i += 3) {
          let x = clean[i],
            y = clean[i + 1],
            z = clean[i + 2]
          let crush = front * max(0, -z - 1.21) - back * max(0, z - 1.27)
          let inward = (left * max(0, -x - 0.31) - right * max(0, x - 0.31)) * max(0, 1 - abs(z) * 0.63)
          let wobble = sin(x * 14.3 + z * 17) * 0.064
          attr.array[i] = x + inward * (0.61 + wobble) + abs(crush) * wobble
          attr.array[i + 1] =
            y + abs(crush) * (0.15 + wobble) * max(0, 1 - abs(y - 0.9)) + inward * wobble
          attr.array[i + 2] = z + crush * (0.61 + wobble)
        }
        attr.needsUpdate = true
      }
    }
    let h = sim.crash,
      t = h ? sim.time - h.time : 9
    debris.visible = !!(h && t < 0.72 && h.hard > 0.19)
    if (debris.visible) {
      let along = [1.88, -1.84, 0, 0][h.region],
        side = [0, 0, -0.92, 0.92][h.region],
        x = h.x + sin(h.yaw) * along + cos(h.yaw) * side,
        z = -h.d - cos(h.yaw) * along + sin(h.yaw) * side
      for (let i = 0; i < 48; i++) {
        let k = i * 6,
          v = h.hard * (2 + (i % 10)),
          a = i * 2.4
        for (let j = 0; j < 2; j++) {
          let dt = t + j * 0.027
          positions[k + j * 3] = x + sin(a) * v * dt
          positions[k + j * 3 + 1] = h.y + max(0.06, 0.54 + dt * (2 + cos(a) * 2.2) - 7 * dt * dt)
          positions[k + j * 3 + 2] = z + cos(a) * v * dt
        }
      }
      sparks.attributes.position.needsUpdate = true
      debris.material.opacity = max(0, 1 - t / 0.72)
    }
    fumes.visible = sim.damage > 0.56
    if (fumes.visible) {
      let x = car.position.x + sin(sim.yaw) * 1.34,
        z = car.position.z - cos(sim.yaw) * 1.34
      for (let i = 0; i < 24; i++) {
        let f = (sim.time * 0.83 + i * 0.04167) % 1
        fog.set(
          [
            x + 0.34 * sin(i * 2.61) + f * 0.5 - sin(sim.yaw) * sim.v * f * 0.25,
            car.position.y + 1 + f * 2,
            z + 0.26 * cos(i) + cos(sim.yaw) * sim.v * f * 0.25,
          ],
          3 * i,
        )
      }
      smoke.attributes.position.needsUpdate = true
    }
  }
}
