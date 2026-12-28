import { getOfflineMove } from './offline.ts'
onmessage = async (e) => {
  let [fen, n] = e.data
  postMessage(await getOfflineMove(fen, n))
}
