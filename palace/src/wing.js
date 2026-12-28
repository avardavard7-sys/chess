import { V, min, max, cos, sin, exp } from './range.js'
const peaks = [
  [0, 1.59, -4],
  [0, 0.1, -9.6],
  [2.53, 3.56, 4.62],
  [-2.53, 3.56, 4.62],
  [7.38, 0, 2.58],
  [-7.38, 0, 2.58],
  [3.71, 0, 6.94],
  [-3.71, 0, 6.94],
]
export function wings(root, scene, plane, club) {
  const fleet = new Map()
  const tint = new Map()
  function label(local) {
    const node = document.createElement('span')
    node.className = 'airNick' + (local ? ' me' : '')
    if (local) node.id = 'pilotNick'
    root.append(node)
    return node
  }
  let self = label(true)
  function position(tag, name, jet, cam, w, h, local) {
    const v = jet.position.clone().project(cam)
    if (tag.textContent !== name) tag.textContent = name
    tag.classList.remove('port', 'starboard')
    if (!local && (v.z < 0 || v.z > 1 || Math.abs(v.x) > 0.88 || Math.abs(v.y) > 0.86)) {
      let left = jet.position.clone().applyMatrix4(cam.matrixWorldInverse).x < 0
      tag.hidden = false
      tag.classList.add(left ? 'port' : 'starboard')
      tag.style.left = (left ? Math.min(w * 0.217, 102) : w - Math.min(w * 0.217, 102)) + 'px'
      tag.style.top = Math.max(149, h * 0.48) + 'px'
      return
    }
    const top = Math.max(...peaks.map((a) => new V(...a).applyMatrix4(jet.matrixWorld).project(cam).y))
    tag.hidden = false
    if (tag.textContent !== name) tag.textContent = name
    let x = ((1 + v.x) * w) / 2,
      y = ((1 - top) * h) / 2
    let radius = Math.min(108, w * 0.218)
    tag.style.left = max(radius, min(w - radius, x)) + 'px'
    tag.style.top = max(32, y - (local ? 9 : 5)) + 'px'
  }
  function update(s, active) {
    if (!club) return
    const now = performance.now()
    if (active) {
      club.publish({ ...s.p, yaw: s.yaw, pitch: s.pitch, bank: s.bank, speed: s.speed })
      for (const user of club.pilots()) {
        let f = fleet.get(user.id)
        if (!f) {
          let jet = plane.clone()
          for (let m of jet.children)
            if (m.material?.color?.getHex() === 0xec1428) {
              if (!tint.has(m.material)) {
                let blue = m.material.clone()
                blue.color.setHex(0x207fad)
                tint.set(m.material, blue)
              }
              m.material = tint.get(m.material)
            }
          f = { jet, tag: label(false), name: user.name }
          fleet.set(user.id, f)
          scene.add(jet)
        }
        f.name = user.name
        f.tag.textContent = f.name
        const a = user.air
        if (a.at !== f.data?.at) {
          f.data = a
          f.stamp = now
          f.dir = new V(-sin(a.yaw) * cos(a.pitch), sin(a.pitch), -cos(a.yaw) * cos(a.pitch))
          if (!f.last) f.jet.position.copy(a)
        }
        let next = new V()
          .copy(a)
          .addScaledVector(f.dir, a.speed * min(0.22, (now - f.stamp) * 0.001 + 0.08))
        f.jet.position.lerp(next, 1 - exp(-0.024 * (now - (f.last ?? now))))
        f.jet.rotation.set(a.pitch, a.yaw, a.bank, 'YXZ')
        f.last = now
        f.jet.visible = f.jet.position.distanceTo(s.p) < 12500 && f.jet.position.distanceTo(s.p) > 9
      }
    } else club.publish(null)
    for (let [id, f] of fleet)
      if (!active || now - f.stamp > 2400 || !club.pilots().some((u) => u.id === id)) {
        scene.remove(f.jet)
        f.tag.remove()
        fleet.delete(id)
      }
  }
  function draw(mode, name, cam, w, h) {
    if (mode === 'hangar' || mode === 'play') position(self, name, plane, cam, w, h, true)
    else self.hidden = true
    let used = [{ x: parseFloat(self.style.left), y: parseFloat(self.style.top) }]
    for (let f of fleet.values()) {
      if (f.jet.visible) {
        position(f.tag, f.name, f.jet, cam, w, h, false)
        let x = parseFloat(f.tag.style.left),
          y = parseFloat(f.tag.style.top)
        for (
          let attempt = 0;
          attempt < 7 && used.some((a) => Math.abs(x - a.x) < 120 && Math.abs(y - a.y) < 28);
          attempt++
        )
          y = y > 116 ? y - 29 : h * 0.66
        used.push({ x, y })
        f.tag.style.top = y + 'px'
      } else {
        f.tag.hidden = false
        f.tag.style.left = '50%'
        f.tag.style.top = '26%'
      }
    }
  }
  return {
    draw,
    update,
    dispose() {
      update(null, false)
      for (let m of tint.values()) m.dispose()
    },
  }
}
