// The score starts on a gesture. Everything, including the short paper sounds,
// is synthesized locally, so play never waits for an audio file to download.
export type Sound = 'tap' | 'sail' | 'hit' | 'guard' | 'deal' | 'echo' | 'enemy' | 'coin' | 'win' | 'lost' | 'no'
export interface Preferences {
  muted: boolean
  music: number
  effects: number
  motion: boolean
  quick: boolean
}

const phrase = [0, 3, 5, 7, 10, 12, 15, 17, 19]
const melodies = [
  [5, 6, 4, 3, 1, 3, 4, 2, 0],
  [3, 5, 4, 6, 5, 3, 2, 1, 3],
  [7, 6, 5, 3, 4, 2, 1, 2, 0],
  [1, 2, 3, 5, 7, 6, 5, 4, 3],
]
const notes = [0, 1.5, 2, 4, 6, 8, 9, 10, 12]

class Soundscape {
  private ctx?: AudioContext
  private music?: GainNode
  private fx?: GainNode
  private noise?: AudioBuffer
  private bar = 0
  private next = 0
  private intensity = 0
  private timer?: number
  private preferences?: Preferences

  configure(prefs: Preferences, intensity: number) {
    this.preferences = prefs
    this.intensity = intensity
    this.volume()
  }

  unlock() {
    if (!window.AudioContext || this.preferences?.muted) return
    if (!this.ctx) {
      const ctx = new AudioContext()
      this.ctx = ctx
      this.music = ctx.createGain()
      this.fx = ctx.createGain()
      this.music.connect(ctx.destination)
      this.fx.connect(ctx.destination)

      // Soft stereo reflections behind the dry plucked notes.
      const delay = ctx.createDelay()
      const feedback = ctx.createGain()
      const damping = ctx.createBiquadFilter()
      delay.delayTime.value = 0.36
      feedback.gain.value = 0.23
      damping.frequency.value = 1350
      this.music.connect(delay).connect(damping).connect(feedback)
      feedback.connect(delay)
      feedback.connect(ctx.destination)

      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.volume()
      this.schedule()
      this.timer = window.setInterval(() => this.schedule(), 400)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          window.clearInterval(this.timer)
          void ctx.suspend().catch(() => {})
        } else {
          void ctx.resume().catch(() => {})
          this.timer = window.setInterval(() => this.schedule(), 400)
        }
      })
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }

  private volume() {
    const p = this.preferences
    if (!p || !this.ctx) return
    this.music?.gain.setTargetAtTime(p.muted ? 0 : p.music / 100, this.ctx.currentTime, 0.04)
    this.fx?.gain.setTargetAtTime(p.muted ? 0 : p.effects / 100, this.ctx.currentTime, 0.02)
  }

  private tone(out: GainNode, freq: number, at: number, amp: number, duration: number, slide = 1, attack = 0.012) {
    const ctx = out.context
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.setValueAtTime(freq, at)
    osc.frequency.exponentialRampToValueAtTime(freq * slide, at + duration)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(amp, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    osc.connect(gain).connect(out)
    osc.start(at)
    osc.stop(at + duration + 0.01)
  }

  private pluck(out: GainNode, f: number, at: number, power: number) {
    this.tone(out, f, at, 0.16 * power, 3.6, 0.996)
    this.tone(out, f * 2.002, at, 0.064 * power, 1.6)
    this.tone(out, f * 3.004, at, 0.036 * power, 0.68)
    this.tone(out, f * 4.006, at, 0.012 * power, 0.23)
  }

  private schedule() {
    if (!this.music || !this.ctx) return
    const now = this.ctx.currentTime
    if (this.next > now + 0.65) return
    const at = Math.max(now + 0.04, this.next)
    const beat = [0.79, 0.6, 0.47][this.intensity]
    const root = [146.83, 130.81, 110][this.intensity]
    const melody = melodies[this.bar % melodies.length]
    const bass = root * 2 ** ([0, -5, -2, -5][this.bar % 4] / 12)
    this.tone(this.music, bass / 2, at, 0.12, 14 * beat, 1, 1)
    this.tone(this.music, bass * 0.75, at, 0.06, 12 * beat, 1, 1.4)
    for (let i = 0; i < melody.length; i++) {
      const f = root * 2 ** (phrase[melody[i]] / 12)
      const time = at + beat * notes[i]
      this.pluck(this.music, f, time, i % 3 === 0 ? 0.8 : 0.49)
      if (i === 3 || i === 6) this.pluck(this.music, f * 1.5, time + 0.12, 0.2)
    }
    if (this.intensity) {
      for (let i = 0; i < 16; i += this.intensity === 2 ? 2 : 4)
        this.tone(this.music, 100, at + i * beat, 0.13, 0.7, 0.42)
    }
    this.next = at + beat * 16
    this.bar++
  }

  play(sound: Sound) {
    if (!this.ctx || !this.fx || !this.noise || this.preferences?.muted) return
    const out = this.fx
    const t = this.ctx.currentTime
    const chime = (freq: number, delay = 0, amp = 0.52) => this.pluck(out, freq, t + delay, amp)
    const brush = (hz: number, volume: number, duration: number) => {
      const source = out.context.createBufferSource()
      source.buffer = this.noise!
      const filter = out.context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(hz, t)
      filter.frequency.exponentialRampToValueAtTime(hz / 3, t + duration)
      const gain = out.context.createGain()
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(volume, t + duration * 0.2)
      gain.gain.exponentialRampToValueAtTime(0.00001, t + duration)
      source.connect(filter).connect(gain).connect(out)
      source.start(t)
      source.stop(t + duration)
    }
    switch (sound) {
      case 'tap': this.tone(out, 670, t, 0.11, 0.15, 0.7); break
      case 'sail': [293.66, 440, 587.32, 659.25].forEach((f, i) => chime(f, i * 0.15)); break
      case 'deal': brush(4000, 0.13, 0.26); break
      case 'enemy': brush(710, 0.4, 0.48); this.tone(out, 125, t + 0.07, 0.32, 0.57, 0.31); break
      case 'hit': brush(2200, 0.38, 0.28); this.tone(out, 225, t, 0.25, 0.24, 0.34); break
      case 'guard': chime(493); chime(740, 0.04, 0.3); break
      case 'echo': [587.3, 880, 1174.6].forEach((f, i) => chime(f, i * 0.085)); break
      case 'coin': chime(1050, 0, 0.36); chime(1575, 0.07, 0.3); break
      case 'win': [293.66, 369.99, 440, 587.33, 880].forEach((f, i) => chime(f, i * 0.12, 0.7)); break
      case 'lost': [293.66, 220, 146.83, 110].forEach((f, i) => chime(f, i * 0.26, 0.8)); break
      case 'no': this.tone(out, 180, t, 0.15, 0.2, 0.65); break
    }
  }
}
export const sound = new Soundscape()
