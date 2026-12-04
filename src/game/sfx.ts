/* Tiny WebAudio synth for game feedback. No audio files, nothing plays until the first user gesture. */
type Wave = OscillatorType
export class Sfx {
  private ctx: AudioContext | null = null
  muted = false
  constructor(muted = false) { this.muted = muted }
  private ac() {
    if (this.muted) return null
    try {
      if (!this.ctx) { const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return null; this.ctx = new AC() }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return this.ctx
    } catch { return null }
  }
  /** One enveloped note. `to` slides the pitch. */
  tone(freq: number, dur = 0.12, type: Wave = 'sine', vol = 0.12, to?: number, delay = 0) {
    const ac = this.ac(); if (!ac) return
    const t = ac.currentTime + delay; const o = ac.createOscillator(); const g = ac.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03)
  }
  noise(dur = 0.18, vol = 0.1, freq = 900) {
    const ac = this.ac(); if (!ac) return
    const len = Math.floor(ac.sampleRate * dur); const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = ac.createBufferSource(); src.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq
    const g = ac.createGain(); g.gain.value = vol; src.connect(f); f.connect(g); g.connect(ac.destination); src.start()
  }
  catchNote(step: number) { const base = 440 * Math.pow(2, Math.min(step, 12) / 12); this.tone(base, 0.16, 'triangle', 0.14); this.tone(base * 1.5, 0.2, 'sine', 0.08, undefined, 0.05) }
  hit() { this.noise(0.22, 0.2, 500); this.tone(150, 0.25, 'sine', 0.2, 60) }
  pop() { this.tone(900, 0.07, 'sine', 0.08, 300) }
  turn() { this.tone(240, 0.5, 'sine', 0.12, 720); this.noise(0.4, 0.05, 1800) }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.13, undefined, i * 0.11)) }
  swap() { this.tone(520, 0.06, 'sine', 0.06, 640) }
  bad() { this.tone(200, 0.12, 'square', 0.05, 150) }
  match(chain: number) { const f = 392 * Math.pow(2, Math.min(chain, 8) * 2 / 12); this.tone(f, 0.16, 'triangle', 0.13); this.tone(f * 1.26, 0.18, 'sine', 0.08, undefined, 0.06) }
  blast() { this.noise(0.3, 0.16, 2400); this.tone(700, 0.3, 'sawtooth', 0.06, 180) }
  buzz(ms = 20) { try { navigator.vibrate?.(ms) } catch {} }
  destroy() { try { this.ctx?.close() } catch {} this.ctx = null }
}

export function loadImages(map: Record<string, string>): Promise<Record<string, HTMLImageElement>> {
  const out: Record<string, HTMLImageElement> = {}
  return Promise.all(Object.entries(map).map(([k, src]) => new Promise<void>(res => { const im = new Image(); im.onload = () => { out[k] = im; res() }; im.onerror = () => res(); im.src = src }))).then(() => out)
}
