import { hash32, mulberry32 } from '@/data/games'
import type { Sfx } from './sfx'

/* Glow Dive: steer the dropper down past the reef, then catch up to ten creatures on the way up.
   The sea is generated from the date, so every member dives the same water each day. */

export type DivePhase = 'ready' | 'down' | 'up' | 'reel' | 'done'
export interface DiveHud { phase: DivePhase; depth: number; maxDepth: number; shields: number; catches: number; score: number }
export interface DiveCatch { kind: string; label: string; value: number }
export interface DiveResult { score: number; depth: number; catches: DiveCatch[]; shieldsLeft: number; depthBonus: number; shieldBonus: number; catchTotal: number }

export const DIVE_W = 360
const PPM = 14
export const DIVE_MAX_DEPTH = 600
export const DIVE_MAX_CATCH = 10

interface Kind { id: string; label: string; value: number; min: number; size: number; w: number; hazard?: boolean; still?: boolean }
export const DIVE_KINDS: Kind[] = [
  { id: 'sardine', label: 'Sardine', value: 10, min: 0, size: 56, w: 5 },
  { id: 'clown', label: 'Clownfish', value: 20, min: 0, size: 54, w: 4 },
  { id: 'tang', label: 'Blue tang', value: 35, min: 60, size: 60, w: 4 },
  { id: 'salmon', label: 'Salmon', value: 60, min: 120, size: 80, w: 3.2 },
  { id: 'arowana', label: 'Golden arowana', value: 120, min: 220, size: 90, w: 2.6 },
  { id: 'lantern', label: 'Lantern fish', value: 200, min: 340, size: 78, w: 2 },
  { id: 'pearl', label: 'Pearl', value: 300, min: 400, size: 56, w: 1.1, still: true },
  { id: 'chest', label: 'Treasure', value: 500, min: 500, size: 64, w: 0.9, still: true },
  { id: 'puffer', label: 'Pufferfish', value: 0, min: 80, size: 60, w: 1.5, hazard: true },
  { id: 'jelly', label: 'Jellyfish', value: 0, min: 160, size: 62, w: 1.4, hazard: true },
]
const KIND = Object.fromEntries(DIVE_KINDS.map(k => [k.id, k])) as Record<string, Kind>

interface Creature { id: number; kind: Kind; x: number; y: number; vx: number; ph: number; gone: boolean; caught: boolean; pop: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; color: string; world: boolean }
interface FloatText { x: number; y: number; text: string; life: number; color: string }
interface Reef { y: number; side: -1 | 1; w: number; h: number; tone: number }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (c1: number[], c2: number[], t: number) => `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',')})`

export interface DiveOptions { seed: string; sprites: Record<string, HTMLImageElement>; sfx: Sfx; onHud: (h: DiveHud) => void; onEnd: (r: DiveResult) => void }

export class DiveGame {
  private ctx: CanvasRenderingContext2D
  private H = 640; private scale = 1; private dpr = 1
  private raf = 0; private last = 0; private running = false; private paused = false
  private creatures: Creature[] = []; private reefs: Reef[] = []; private far: Reef[] = []
  private particles: Particle[] = []; private texts: FloatText[] = []
  private plankton: { x: number; y: number; r: number; a: number }[] = []
  phase: DivePhase = 'ready'
  private depthPx = 0; private maxDepthPx = 0
  private hookX = DIVE_W / 2; private targetX = DIVE_W / 2
  private shields = 2; private hits = 0; private invuln = 0; private stun = 0
  private caught: Creature[] = []
  private camY = 0.3; private shake = 0; private flash = 0; private time = 0; private hudT = 0; private bubbleT = 0
  private drag: { id: number; x0: number; hx0: number } | null = null
  private keys = { l: false, r: false }
  private ended = false

  constructor(private canvas: HTMLCanvasElement, private o: DiveOptions) {
    this.ctx = canvas.getContext('2d')!
    this.build()
    this.resize()
    canvas.addEventListener('pointerdown', this.onDown); canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerup', this.onUp); canvas.addEventListener('pointercancel', this.onUp)
    window.addEventListener('keydown', this.onKey); window.addEventListener('keyup', this.onKey)
    this.draw(); this.pushHud()
  }

  /* ---------- world ---------- */
  private build() {
    const r = mulberry32(hash32('glow-dive:' + this.o.seed)); let id = 0
    let y = 12 * PPM
    const maxY = (DIVE_MAX_DEPTH - 4) * PPM
    while (y < maxY) {
      const t = y / maxY
      y += lerp(96, 60, t) * (0.78 + r() * 0.5)
      const depth = y / PPM
      const pool = DIVE_KINDS.filter(k => k.min <= depth)
      // deeper water favours the rarer kinds
      const weights = pool.map(k => k.w * (k.min > 0 ? 1 + Math.max(0, depth - k.min) / 260 : 1 - t * 0.55))
      let pick = r() * weights.reduce((a, b) => a + b, 0); let kind = pool[0]
      for (let i = 0; i < pool.length; i++) { pick -= weights[i]; if (pick <= 0) { kind = pool[i]; break } }
      const speed = kind.still ? 0 : (kind.id === 'jelly' ? 10 + r() * 14 : 24 + r() * 44 + depth * 0.05)
      this.creatures.push({ id: id++, kind, x: 44 + r() * (DIVE_W - 88), y, vx: speed * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, gone: false, caught: false, pop: 0 })
    }
    for (let ry = 60; ry < maxY + 900; ry += 110 + r() * 150) this.reefs.push({ y: ry, side: r() < 0.5 ? -1 : 1, w: 26 + r() * 30, h: 90 + r() * 150, tone: r() })
    for (let ry = 0; ry < maxY + 900; ry += 260 + r() * 260) this.far.push({ y: ry, side: r() < 0.5 ? -1 : 1, w: 70 + r() * 80, h: 240 + r() * 240, tone: r() })
    for (let i = 0; i < 46; i++) this.plankton.push({ x: r() * DIVE_W, y: r() * 900, r: 0.6 + r() * 1.6, a: 0.15 + r() * 0.35 })
  }

  resize = () => {
    const rect = this.canvas.getBoundingClientRect(); if (!rect.width) return
    this.dpr = Math.min(3, window.devicePixelRatio || 1); this.scale = rect.width / DIVE_W; this.H = rect.height / this.scale
    this.canvas.width = Math.round(rect.width * this.dpr); this.canvas.height = Math.round(rect.height * this.dpr)
    if (!this.running) this.draw()
  }

  /* ---------- input ---------- */
  private toX(e: PointerEvent) { const r = this.canvas.getBoundingClientRect(); return (e.clientX - r.left) / this.scale }
  private onDown = (e: PointerEvent) => { this.drag = { id: e.pointerId, x0: this.toX(e), hx0: this.targetX }; try { this.canvas.setPointerCapture(e.pointerId) } catch {} }
  private onMove = (e: PointerEvent) => { if (!this.drag || this.drag.id !== e.pointerId) return; this.targetX = clamp(this.drag.hx0 + (this.toX(e) - this.drag.x0) * 1.2, 20, DIVE_W - 20) }
  private onUp = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) this.drag = null }
  private onKey = (e: KeyboardEvent) => { const d = e.type === 'keydown'; if (e.key === 'ArrowLeft' || e.key === 'a') this.keys.l = d; if (e.key === 'ArrowRight' || e.key === 'd') this.keys.r = d }

  /* ---------- lifecycle ---------- */
  start() { if (this.phase !== 'ready') return; this.phase = 'down'; this.running = true; this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); this.o.sfx.tone(330, 0.3, 'sine', 0.1, 520) }
  setPaused(p: boolean) { this.paused = p; if (!p && this.running) { this.last = performance.now(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.loop) } }
  /** Turn around early: the member chooses to head back up before the third hit. */
  rise() { if (this.phase === 'down' && this.depthPx > 8 * PPM) this.turn() }
  destroy() {
    this.running = false; cancelAnimationFrame(this.raf)
    const c = this.canvas; c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove); c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onUp)
    window.removeEventListener('keydown', this.onKey); window.removeEventListener('keyup', this.onKey)
  }

  private loop = (now: number) => {
    if (!this.running) return
    if (this.paused) return
    const dt = Math.min(0.034, (now - this.last) / 1000); this.last = now
    this.update(dt); this.draw()
    this.hudT += dt; if (this.hudT > 0.1) { this.hudT = 0; this.pushHud() }
    this.raf = requestAnimationFrame(this.loop)
  }

  private score() { return this.caught.reduce((t, c) => t + c.kind.value, 0) }
  private pushHud() { this.o.onHud({ phase: this.phase, depth: Math.round(this.depthPx / PPM), maxDepth: Math.round(this.maxDepthPx / PPM), shields: this.shields, catches: this.caught.length, score: this.score() }) }

  private turn() {
    if (this.phase !== 'down') return
    this.phase = 'up'; this.maxDepthPx = this.depthPx; this.invuln = 1.1; this.o.sfx.turn(); this.o.sfx.buzz(40)
    this.texts.push({ x: DIVE_W / 2, y: this.H * 0.42, text: 'RISING · CATCH TEN', life: 1.8, color: '#ffe7b3' })
    this.burst(this.hookX, this.depthPx, 26, '#ffe2a8', true)
  }

  private burst(x: number, y: number, n: number, color: string, world: boolean) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const s = 40 + Math.random() * 190; this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 0.4 + Math.random() * 0.5, r: 1.5 + Math.random() * 3, color, world }) }
  }

  private update(dt: number) {
    this.time += dt
    const depthM = this.depthPx / PPM
    // steering
    const kx = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0); if (kx) this.targetX = clamp(this.targetX + kx * 300 * dt, 20, DIVE_W - 20)
    if (this.stun > 0) this.stun -= dt
    this.hookX += (this.targetX - this.hookX) * Math.min(1, dt * (this.stun > 0 ? 5 : 16))
    if (this.invuln > 0) this.invuln -= dt
    // vertical motion
    if (this.phase === 'down') {
      const v = lerp(205, 430, clamp(depthM / DIVE_MAX_DEPTH, 0, 1)) * (this.stun > 0 ? 0.45 : 1)
      this.depthPx += v * dt; this.maxDepthPx = this.depthPx
      if (this.depthPx >= DIVE_MAX_DEPTH * PPM) { this.depthPx = DIVE_MAX_DEPTH * PPM; this.turn() }
    } else if (this.phase === 'up') {
      this.depthPx -= (this.stun > 0 ? 120 : 285) * dt
      if (this.depthPx <= 0) { this.depthPx = 0; this.finish() }
    } else if (this.phase === 'reel') {
      this.depthPx -= 1500 * dt
      if (this.depthPx <= 0) { this.depthPx = 0; this.finish() }
    }
    this.camY += ((this.phase === 'down' ? 0.3 : 0.64) - this.camY) * Math.min(1, dt * 2.4)
    // creatures
    const hy = this.depthPx; const viewTop = hy - this.H; const viewBot = hy + this.H
    for (const c of this.creatures) {
      if (c.gone || c.caught) continue
      if (c.y < viewTop - 200 || c.y > viewBot + 200) continue
      c.x += c.vx * dt
      const m = c.kind.size * 0.36
      if (c.x < m) { c.x = m; c.vx = Math.abs(c.vx) } else if (c.x > DIVE_W - m) { c.x = DIVE_W - m; c.vx = -Math.abs(c.vx) }
      if (c.pop > 0) c.pop -= dt
      if (this.phase !== 'down' && this.phase !== 'up') continue
      const bob = c.kind.id === 'jelly' ? Math.sin(this.time * 1.6 + c.ph) * 10 : Math.sin(this.time * 2.2 + c.ph) * 3
      const dx = c.x - this.hookX; const dy = (c.y + bob) - hy
      const rad = c.kind.size * 0.3 + (this.phase === 'up' && !c.kind.hazard ? 20 : 13)
      if (dx * dx * 0.72 + dy * dy > rad * rad) continue
      if (this.phase === 'down') {
        if (this.invuln > 0) continue
        this.hits++; this.invuln = 0.95; this.stun = 0.35; this.shake = 0.35; this.flash = 0.5
        this.targetX = clamp(this.hookX + (dx > 0 ? -44 : 44), 20, DIVE_W - 20); c.pop = 0.3
        this.o.sfx.hit(); this.o.sfx.buzz(60)
        if (this.shields > 0) { this.shields--; this.burst(this.hookX, hy, 22, '#bff3ff', true); this.texts.push({ x: this.hookX, y: this.H * this.camY - 46, text: this.shields ? 'SHIELD BURST' : 'LAST SHIELD GONE', life: 1.1, color: '#c9f4ff' }) }
        if (this.hits >= 3) this.turn()
      } else if (c.kind.hazard) {
        if (this.invuln > 0) continue
        this.invuln = 0.9; this.stun = 0.4; this.shake = 0.3; this.flash = 0.4; this.o.sfx.hit(); this.o.sfx.buzz(50)
        const lost = this.caught.pop()
        if (lost) { lost.caught = false; lost.gone = true; this.texts.push({ x: this.hookX, y: this.H * this.camY - 40, text: `LOST ${lost.kind.label.toUpperCase()}`, life: 1.2, color: '#ffb4a8' }); this.burst(this.hookX, hy + 40, 16, '#ffb4a8', true) }
      } else if (this.caught.length < DIVE_MAX_CATCH) {
        c.caught = true; this.caught.push(c)
        this.o.sfx.catchNote(this.caught.length); this.o.sfx.buzz(15)
        this.texts.push({ x: clamp(c.x, 40, DIVE_W - 40), y: this.H * this.camY + dy - 18, text: `+${c.kind.value}`, life: 1, color: c.kind.value >= 200 ? '#ffd76a' : '#ffffff' })
        this.burst(c.x, c.y, c.kind.value >= 200 ? 30 : 14, c.kind.value >= 200 ? '#ffd76a' : '#fff3d6', true)
        if (this.caught.length >= DIVE_MAX_CATCH) { this.phase = 'reel'; this.o.sfx.win(); this.texts.push({ x: DIVE_W / 2, y: this.H * 0.4, text: 'FULL LINE', life: 1.6, color: '#ffd76a' }) }
      }
    }
    // bubbles from the hook
    this.bubbleT -= dt
    if (this.bubbleT <= 0 && this.phase !== 'done') { this.bubbleT = 0.07; this.particles.push({ x: this.hookX + (Math.random() - 0.5) * 12, y: hy + (this.phase === 'down' ? -26 : 30), vx: (Math.random() - 0.5) * 16, vy: this.phase === 'down' ? -60 - Math.random() * 60 : 40 + Math.random() * 40, life: 0, max: 0.9, r: 1.2 + Math.random() * 2.4, color: 'rgba(220,250,255,.75)', world: true }) }
    for (const p of this.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97 }
    this.particles = this.particles.filter(p => p.life < p.max)
    for (const t of this.texts) { t.life -= dt; t.y -= 26 * dt }
    this.texts = this.texts.filter(t => t.life > 0)
    if (this.shake > 0) this.shake -= dt; if (this.flash > 0) this.flash -= dt
  }

  private finish() {
    if (this.ended) return; this.ended = true
    this.phase = 'done'; this.running = false; this.draw()
    const depth = Math.round(this.maxDepthPx / PPM)
    const catchTotal = this.score(); const depthBonus = depth * 2; const shieldBonus = this.shields * 150
    this.pushHud(); if (this.caught.length) this.o.sfx.win()
    this.o.onEnd({ score: catchTotal + depthBonus + shieldBonus, depth, catches: this.caught.map(c => ({ kind: c.kind.id, label: c.kind.label, value: c.kind.value })), shieldsLeft: this.shields, depthBonus, shieldBonus, catchTotal })
  }

  /* ---------- drawing ---------- */
  private draw() {
    const g = this.ctx; const W = DIVE_W; const H = this.H
    g.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0)
    const t = clamp(this.depthPx / (DIVE_MAX_DEPTH * PPM), 0, 1)
    // water: one vertical gradient that darkens with depth
    const grad = g.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, mix([52, 150, 164], [8, 46, 60], t)); grad.addColorStop(1, mix([18, 92, 108], [3, 20, 30], t))
    g.fillStyle = grad; g.fillRect(0, 0, W, H)
    const sx = this.shake > 0 ? (Math.random() - 0.5) * 9 * (this.shake / 0.35) : 0
    g.save(); g.translate(sx, 0)
    const hookSY = H * this.camY; const off = hookSY - this.depthPx
    // light rays near the surface
    const rayA = clamp(1 - this.depthPx / (150 * PPM), 0, 1) * 0.16
    if (rayA > 0.004) {
      g.save(); g.globalCompositeOperation = 'screen'
      for (let i = 0; i < 5; i++) { const x = 30 + i * 78 + Math.sin(this.time * 0.3 + i) * 14; const rg = g.createLinearGradient(x, 0, x + 60, H * 0.9); rg.addColorStop(0, `rgba(220,255,250,${rayA})`); rg.addColorStop(1, 'rgba(220,255,250,0)'); g.fillStyle = rg; g.beginPath(); g.moveTo(x - 10, -10); g.lineTo(x + 26, -10); g.lineTo(x + 110, H); g.lineTo(x + 30, H); g.closePath(); g.fill() }
      g.restore()
    }
    // far reef, slower parallax
    for (const r of this.far) { const y = r.y * 0.55 + off * 0.55 + H * 0.2; if (y < -r.h || y > H + r.h) continue; g.fillStyle = `rgba(6,40,52,${0.16 + r.tone * 0.1})`; this.blob(r.side < 0 ? -r.w * 0.45 : W + r.w * 0.45, y, r.w, r.h) }
    // plankton
    for (const p of this.plankton) { const y = ((p.y + off * 0.7) % 900 + 900) % 900 * (H / 900); g.fillStyle = `rgba(220,255,245,${p.a})`; g.beginPath(); g.arc(p.x, y, p.r, 0, 6.28); g.fill() }
    // depth markers
    g.font = '600 9px Jost, system-ui, sans-serif'; g.textAlign = 'left'
    const first = Math.floor((this.depthPx - hookSY) / (50 * PPM)) * 50
    for (let m = Math.max(50, first); m <= DIVE_MAX_DEPTH; m += 50) { const y = m * PPM + off; if (y > H + 10) break; if (y < -10) continue; g.strokeStyle = 'rgba(255,255,255,.13)'; g.setLineDash([3, 7]); g.lineWidth = 1; g.beginPath(); g.moveTo(34, y); g.lineTo(W - 8, y); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText(`${m} M`, 8, y + 3) }
    // surface
    if (off > -40) { const sg = g.createLinearGradient(0, off - 60, 0, off + 26); sg.addColorStop(0, 'rgba(225,250,250,.95)'); sg.addColorStop(1, 'rgba(225,250,250,0)'); g.fillStyle = sg; g.fillRect(0, off - 60, W, 86) }
    // near reef walls
    for (const r of this.reefs) {
      const y = r.y + off; if (y < -r.h || y > H + r.h) continue
      const edge = r.side < 0 ? 0 : W; const dir = -r.side; const rock = mix([10, 60, 72], [4, 26, 36], clamp(t + r.tone * 0.25, 0, 1))
      // kelp fronds swaying from the rock
      g.lineCap = 'round'
      for (let k = 0; k < 3; k++) { const ky = y + (k - 1) * r.h * 0.26; const len = r.w * (0.9 + k * 0.25) + 14; const sway = Math.sin(this.time * 1.3 + r.tone * 9 + k) * 7; g.strokeStyle = mix([28, 120, 104], [10, 56, 58], clamp(t + 0.1 * k, 0, 1)); g.lineWidth = 5 - k; g.beginPath(); g.moveTo(edge, ky + 10); g.quadraticCurveTo(edge + dir * len * 0.5, ky + sway, edge + dir * len, ky - 22 + sway * 1.6); g.stroke() }
      // lumpy rock built from overlapping rounds
      g.fillStyle = rock; this.blob(edge - dir * r.w * 0.2, y, r.w, r.h)
      this.blob(edge - dir * r.w * 0.05, y - r.h * 0.3, r.w * 0.7, r.h * 0.42); this.blob(edge - dir * r.w * 0.1, y + r.h * 0.32, r.w * 0.82, r.h * 0.4)
      g.fillStyle = 'rgba(140,235,220,.08)'; this.blob(edge - dir * r.w * 0.3, y - r.h * 0.14, r.w * 0.72, r.h * 0.5)
      // a small coral glow dot or two
      g.fillStyle = `rgba(255,190,140,${0.25 + r.tone * 0.3})`; g.beginPath(); g.arc(edge + dir * r.w * 0.45, y + r.h * 0.1, 2.2, 0, 6.28); g.arc(edge + dir * r.w * 0.3, y - r.h * 0.22, 1.6, 0, 6.28); g.fill()
    }
    // line
    g.strokeStyle = 'rgba(255,245,225,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(this.hookX + (W / 2 - this.hookX) * 0.25, -10); g.quadraticCurveTo(this.hookX, hookSY * 0.5, this.hookX, hookSY - 30); g.stroke()
    // creatures
    const up = this.phase === 'up' || this.phase === 'reel'
    for (const c of this.creatures) {
      if (c.gone || c.caught) continue
      const y = c.y + off; if (y < -70 || y > H + 70) continue
      const bob = c.kind.id === 'jelly' ? Math.sin(this.time * 1.6 + c.ph) * 10 : Math.sin(this.time * 2.2 + c.ph) * 3
      this.sprite(c.kind.id, c.x, y + bob, c.kind.size * (c.pop > 0 ? 1.18 : 1), c.vx > 0, up ? (c.kind.hazard ? 'rgba(255,90,70,.9)' : 'rgba(255,214,120,.95)') : null, c.kind.id === 'jelly' ? 0 : Math.sin(this.time * 5 + c.ph) * 0.05)
    }
    // catch trailing under the hook
    this.caught.forEach((c, i) => { const yy = hookSY + 34 + i * 17; const xx = this.hookX + Math.sin(this.time * 4 + i * 0.9) * (3 + i * 0.5); this.sprite(c.kind.id, xx, yy, c.kind.size * 0.46, i % 2 === 0, null, Math.PI / 2 * 0.86) })
    // world particles
    for (const p of this.particles) { if (!p.world) continue; const a = 1 - p.life / p.max; g.globalAlpha = a; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y + off, p.r, 0, 6.28); g.fill() }
    g.globalAlpha = 1
    this.drawHook(hookSY)
    g.restore()
    // floating text
    g.textAlign = 'center'
    for (const tx of this.texts) { g.globalAlpha = clamp(tx.life * 2, 0, 1); g.font = `600 ${tx.text.length > 8 ? 13 : 17}px Jost, system-ui, sans-serif`; g.fillStyle = 'rgba(0,20,28,.55)'; g.fillText(tx.text, tx.x + 1, tx.y + 1.5); g.fillStyle = tx.color; g.fillText(tx.text, tx.x, tx.y) }
    g.globalAlpha = 1
    // edge vignette and hit flash
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,10,16,${0.35 + t * 0.25})`); g.fillStyle = vg; g.fillRect(0, 0, W, H)
    if (this.flash > 0) { g.fillStyle = `rgba(255,70,50,${this.flash * 0.45})`; g.fillRect(0, 0, W, H) }
  }

  private blob(cx: number, cy: number, w: number, h: number) { const g = this.ctx; g.beginPath(); g.ellipse(cx, cy, w, h / 2, 0, 0, 6.28); g.fill() }

  private sprite(id: string, x: number, y: number, size: number, flip: boolean, glow: string | null, rot: number) {
    const g = this.ctx; const im = this.o.sprites[id]
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1)
    if (glow) { g.shadowColor = glow; g.shadowBlur = 14 }
    if (im) g.drawImage(im, -size / 2, -size / 2, size, size)
    else { g.fillStyle = KIND[id]?.hazard ? '#ff8a70' : '#ffe2a8'; g.beginPath(); g.ellipse(0, 0, size * 0.4, size * 0.22, 0, 0, 6.28); g.fill() }
    g.restore()
  }

  private drawHook(y: number) {
    const g = this.ctx; const x = this.hookX; const im = this.o.sprites.hook
    const blink = this.invuln > 0 && Math.floor(this.time * 18) % 2 === 0
    // glow
    const gl = g.createRadialGradient(x, y + 8, 2, x, y + 8, 46); gl.addColorStop(0, 'rgba(255,214,130,.55)'); gl.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y + 8, 46, 0, 6.28); g.fill()
    // bubble shields
    for (let i = 0; i < this.shields; i++) { const r = 26 + i * 8 + Math.sin(this.time * 3 + i) * 1.2; g.strokeStyle = `rgba(190,245,255,${0.75 - i * 0.2})`; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.stroke(); g.fillStyle = 'rgba(190,245,255,.07)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r - 3, -2.3, -1.5); g.stroke() }
    g.globalAlpha = blink ? 0.35 : 1
    const h = 62; const w = im ? h * (im.width / im.height) : 13
    if (im) g.drawImage(im, x - w / 2, y - h / 2, w, h); else { g.fillStyle = '#ffd98a'; g.fillRect(x - 4, y - 24, 8, 44) }
    g.globalAlpha = 1
  }
}
