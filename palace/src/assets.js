import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import world from '../assets/world.bin'
import atelier from '../assets/atelier.bin'
import puzzles from '../assets/puzzles.bin'
import p1 from '../assets/Portrait_01.png'
import p2 from '../assets/Portrait_02.png'
import p3 from '../assets/Portrait_03.png'
import p4 from '../assets/Portrait_04.png'
import p5 from '../assets/Portrait_05.png'
import p6 from '../assets/Portrait_06.png'

export { default as skin } from '../assets/Characters_Color.png'
export { default as logo } from '../assets/logo.png'
import { elfCards } from './elves.js'
export const portraits = [p1, p2, p3, p4, p5, p6, ...elfCards]

async function loadData(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error('Failed to load ' + url)
  const bytes = new Uint8Array(await response.arrayBuffer())
  return JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
}

export function loadWorld() {
  return Promise.all([world, atelier, puzzles].map(loadData))
}
