const encode = (a) => btoa(String.fromCharCode(...new Uint8Array(a)))
const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const curve = { name: 'ECDH', namedCurve: 'P-256' }
const utf8 = new TextEncoder()
// Sender id comes from the authenticated movement channel. Only the selected peer
// has the key for their frame. No audio or private keys go into database rows.
export async function identity() {
  const keys = await crypto.subtle.generateKey(curve, false, ['deriveKey'])
  const pub = encode(await crypto.subtle.exportKey('raw', keys.publicKey))
  async function peer(value) {
    const publicKey = await crypto.subtle.importKey('raw', decode(value), curve, false, [])
    return crypto.subtle.deriveKey(
      { name: 'ECDH', public: publicKey },
      keys.privateKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
  }
  return { pub, peer }
}
const params = (iv, from, to, seq, mode) => ({
  name: 'AES-GCM',
  iv,
  additionalData: utf8.encode(JSON.stringify([from, to, seq, mode])),
})
export async function seal(bytes, seq, from, targets, mode) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const frames = await Promise.all(
    targets.map(async ([to, key]) => [
      to,
      encode(await crypto.subtle.encrypt(params(iv, from, to, seq, mode), key, bytes)),
    ]),
  )
  return { type: 'frame', iv: encode(iv), seq, mode, frames: Object.fromEntries(frames) }
}
export async function unseal(data, key, from, to) {
  const s = data.frames?.[to]
  if (
    typeof s !== 'string' ||
    s.length !== 2584 ||
    data.iv?.length !== 16 ||
    !Number.isSafeInteger(data.seq)
  )
    return
  return new Uint8Array(
    await crypto.subtle.decrypt(
      params(decode(data.iv), from, to, data.seq, data.mode),
      key,
      decode(s),
    ),
  )
}
