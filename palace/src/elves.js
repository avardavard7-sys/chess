import * as T from 'three'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import bodyURL from '../assets/elves.bin'
import h1 from '../assets/House1.png'
import h2 from '../assets/House2.png'
import h3 from '../assets/House3.png'
import h4 from '../assets/House4.png'
import h5 from '../assets/House5.png'
import h6 from '../assets/House6.png'
import e1 from '../assets/Elf1.png'
import e2 from '../assets/Elf2.png'
import e3 from '../assets/Elf3.png'
import e4 from '../assets/Elf4.png'
import e5 from '../assets/Elf5.png'
import e6 from '../assets/Elf6.png'

export const elfCards = [e1, e2, e3, e4, e5, e6]
export const titles = [
  'Тёмный принц',
  'Белый принц',
  'Тень',
  'Странник',
  'Лесной страж',
  'Белый рыцарь',
]
// Each model is split at the original shoulder and hip joints for the hall animation rig.
export async function loadElves(chars, limbs) {
  const response = await fetch(bodyURL, { signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw Error('elves')
  const bytes = gunzipSync(new Uint8Array(await response.arrayBuffer()))
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let at = 0
  const u32 = () => {
    at += 4
    return view.getUint32(at - 4, true)
  }
  const i16 = () => {
    at += 2
    return view.getInt16(at - 2, true)
  }
  const loader = new T.TextureLoader()
  const ready = []
  for (const url of [h1, h2, h3, h4, h5, h6]) {
    const texture = loader.load(url)
    texture.colorSpace = T.SRGBColorSpace
    const material = new T.MeshStandardMaterial({
      map: texture,
      side: T.DoubleSide,
      roughness: 0.78,
    })
    const group = new T.Group()
    for (let part = 0; part < 5; part++) {
      const n = u32(),
        count = u32()
      const xyz = new Float32Array(3 * n),
        uv = new Float32Array(2 * n),
        norm = new Float32Array(3 * n)
      const leg = part > 2,
        side = part % 2 ? 1 : -1
      const z = part ? (leg ? 1.86 : 3.02) : 0,
        x = part ? side * (leg ? 0.28 : 0.66) : 0
      for (let i = 0; i < n; i++) {
        xyz[3 * i] = i16() / 2350 - x
        xyz[3 * i + 1] = i16() / 2350
        xyz[3 * i + 2] = i16() / 2350 - z
        uv[2 * i] = i16() / 16000
        uv[2 * i + 1] = i16() / 16000
        for (let j = 0; j < 3; j++) norm[3 * i + j] = view.getInt8(at++) / 126
      }
      const indices = new Uint16Array(count)
      for (let j = 0; j < count; j++) {
        indices[j] = view.getUint16(at, true)
        at += 2
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(xyz, 3))
      geo.setAttribute('normal', new T.BufferAttribute(norm, 3))
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
      geo.setIndex(new T.BufferAttribute(indices, 1))
      const mesh = new T.Mesh(geo, material)
      if (!part) {
        group.add(mesh)
        continue
      }
      const pivot = new T.Group()
      pivot.position.set(x, 0, z)
      pivot.userData.side = side
      pivot.add(mesh)
      group.add(pivot)
      ready.push([pivot, side * (leg ? 1 : -1)])
    }
    chars.push(group)
  }
  limbs.push(...ready)
}
