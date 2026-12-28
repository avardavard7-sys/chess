import * as T from 'three'
import { canvas } from './weather.js'
import { motor } from './motor.js'
export function convoy(scene, g, network) {
  const pool = []
  function create() {
    const model = motor(g.r, g.r ? 0xff9d31 : 0x358ed1, true)
    const map = canvas(512, 84, () => {})
    const label = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
    model.add(label)
    label.position.set(0, 3.08, 0)
    scene.add(model)
    return { model, label, map, id: 0, name: '' }
  }
  return (dt, menu, low) => {
    for (const item of pool) item.model.visible = false
    if (!network || menu) return
    const nearby = network
      .drivers()
      .filter((p) => p.car.r === !!g.r && Math.abs(p.car.d - g.d) < 260 && Math.abs(p.car.u - g.u) < 240)
      .sort((a, b) => Math.abs(a.car.d - g.d) - Math.abs(b.car.d - g.d))
      .slice(0, network.round ? 4 : low ? 3 : 6)
    for (const p of nearby) {
      let item = pool.find((s) => s.id === p.id) || pool.find((s) => !nearby.some((v) => v.id === s.id))
      if (!item) {
        item = create()
        pool.push(item)
      }
      const { model, label, map } = item,
        a = p.car
      const dist = Math.hypot(a.d - g.d, a.u - g.u)
      if (dist < (network.round ? 1.45 : 3.3)) continue
      if (item.name !== p.name) {
        const c = map.image.getContext('2d')
        c.clearRect(0, 0, 512, 84)
        c.fillStyle = '#0b2926eb'
        c.beginPath()
        c.roundRect(0, 0, 512, 84, 38)
        c.fill()
        c.font = 'bold 43px system-ui'
        c.textAlign = 'center'
        c.fillStyle = '#ffe0a2'
        c.fillText(p.name, 256, 57, 459)
        map.needsUpdate = true
        item.name = p.name
      }
      const f = item.id !== p.id || Math.abs(model.position.z + a.d) > 32 ? 1 : 1 - Math.exp(-dt * 13)
      item.id = p.id
      model.visible = true
      const x = g.center(a.d) + a.u,
        y = g.height(a.u, a.d) + a.lift + 0.02
      model.position.lerp(new T.Vector3(x, y, -a.d), f)
      const pitch = Math.atan2(g.height(a.u, a.d + 1) - g.height(a.u, a.d - 1), 2)
      model.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(pitch, -a.yaw, 0, 'YXZ')), f)
      let w = Math.min(28, Math.max(3.9, dist * 0.21))
      label.scale.set(w, w * 0.164, 1)
    }
  }
}
