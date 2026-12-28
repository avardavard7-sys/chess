// 160 ms mono frames. Downsample in the audio thread, never on the render loop.
class PalaceMic extends AudioWorkletProcessor {
  constructor() {
    super()
    this.samples = new Uint8Array(1920)
    this.n = this.phase = this.sum = this.count = 0
  }
  process(inputs) {
    const channel = inputs[0]?.[0]
    if (!channel) return true
    for (const v of channel) {
      this.sum += v
      this.count++
      this.phase += 12000
      if (this.phase >= sampleRate) {
        this.phase -= sampleRate
        const x = Math.max(-1, Math.min(1, this.sum / this.count))
        this.samples[this.n++] =
          128 + Math.round((127 * Math.sign(x) * Math.log1p(255 * Math.abs(x))) / Math.log(256))
        this.sum = this.count = 0
        if (this.n === this.samples.length) {
          this.port.postMessage(this.samples)
          this.n = 0
        }
      }
    }
    return true
  }
}
registerProcessor('palace-mic', PalaceMic)
