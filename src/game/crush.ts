import { hash32, mulberry32 } from '@/data/games'
import type { Sfx } from './sfx'

/* Beauty Crush: a match-three board. The starting board and every refill come from the date,
   so every member plays the same board each day. No timer; a fixed number of moves. */

export const CRUSH_COLS = 7
export const CRUSH_ROWS = 8
export const CRUSH_W = 360
const PAD = 8
const CELL = (CRUSH_W - PAD * 2) / CRUSH_COLS
export const CRUSH_H = PAD * 2 + CELL * CRUSH_ROWS
export const CRUSH_TYPES = ['t-jar', 't-drop', 't-bead', 't-flower', 't-leaf', 't-pearl'] as const
const COLORS = ['#b9713f', '#f2b62f', '#3fa8ee', '#ef5d94', '#49b25c', '#e9dccb']
type Special = '' | 'row' | 'col' | 'burst' | 'bomb'
interface Tile { id: number; type: number; special: Special; c: number; r: number; x: number; y: number; scale: number; alpha: number; rot: number }
interface Tween { o: any; k: string; a: number; b: number; t: number; d: number; ease: (t: number) => number; done?: () => void }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; color: string }
interface FloatText { x: number; y: number; text: string; life: number; size: number }
interface Beam { kind: 'row' | 'col'; i: number; life: number }
export interface CrushHud { score: number; moves: number; chain: number; busy: boolean; armed: boolean; over: boolean }
export interface CrushResult { score: number; movesUsed: number; maxChain: number; cleared: number }
export interface CrushOptions { seed: string; moves: number; sprites: Record<string, HTMLImageElement>; sfx: Sfx; onHud: (h: CrushHud) => void; onEnd: (r: CrushResult) => void; onBurstUsed?: () => void }

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const easeIn = (t: number) => t * t
const easeBounce = (t: number) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375 }

export class CrushGame {
  private ctx: CanvasRenderingContext2D
  private grid: (Tile | null)[][] = []
  private rnd: () => number
  private nextId = 1
  private tweens: Tween[] = []; private particles: Particle[] = []; private texts: FloatText[] = []; private beams: Beam[] = []
  private raf = 0; private last = 0; private time = 0; private dpr = 1; private scale = 1
  private busy = false; private over = false
  private selected: Tile | null = null
  private down: { tile: Tile; x: number; y: number; id: number } | null = null
  private hintTiles: Tile[] = []; private idle = 0; private armed = false
  score = 0; moves: number; private maxChain = 0; private cleared = 0; private shakeT = 0

  constructor(private canvas: HTMLCanvasElement, private o: CrushOptions) {
    this.ctx = canvas.getContext('2d')!
    this.rnd = mulberry32(hash32('beauty-crush:' + o.seed))
    this.moves = o.moves
    this.fill()
    this.resize()
    canvas.addEventListener('pointerdown', this.onDown); canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerup', this.onUp); canvas.addEventListener('pointercancel', this.onCancel)
    this.last = performance.now(); this.raf = requestAnimationFrame(this.loop)
    this.intro(); this.hud()
  }

  /* ---------- board ---------- */
  private make(type: number, c: number, r: number, special: Special = ''): Tile { return { id: this.nextId++, type, special, c, r, x: c, y: r, scale: 1, alpha: 1, rot: 0 } }
  private randType() { return Math.floor(this.rnd() * CRUSH_TYPES.length) }
  private fill() {
    for (let attempt = 0; attempt < 40; attempt++) {
      this.grid = []
      for (let r = 0; r < CRUSH_ROWS; r++) { this.grid.push([]); for (let c = 0; c < CRUSH_COLS; c++) {
        let type = this.randType(); let guard = 0
        while (guard++ < 12 && ((c >= 2 && this.grid[r][c - 1]!.type === type && this.grid[r][c - 2]!.type === type) || (r >= 2 && this.grid[r - 1][c]!.type === type && this.grid[r - 2][c]!.type === type))) type = this.randType()
        this.grid[r].push(this.make(type, c, r))
      } }
      if (this.findMove()) return
    }
  }
  private at(c: number, r: number) { return c >= 0 && c < CRUSH_COLS && r >= 0 && r < CRUSH_ROWS ? this.grid[r][c] : null }
  private runs() {
    const out: { cells: Tile[]; dir: 'h' | 'v' }[] = []
    for (let r = 0; r < CRUSH_ROWS; r++) { let c = 0; while (c < CRUSH_COLS) { const t = this.grid[r][c]; let e = c + 1; if (t && t.special !== 'bomb') while (e < CRUSH_COLS && this.grid[r][e] && this.grid[r][e]!.type === t.type && this.grid[r][e]!.special !== 'bomb') e++; if (t && e - c >= 3) out.push({ cells: this.grid[r].slice(c, e) as Tile[], dir: 'h' }); c = Math.max(e, c + 1) } }
    for (let c = 0; c < CRUSH_COLS; c++) { let r = 0; while (r < CRUSH_ROWS) { const t = this.grid[r][c]; let e = r + 1; if (t && t.special !== 'bomb') while (e < CRUSH_ROWS && this.grid[e][c] && this.grid[e][c]!.type === t.type && this.grid[e][c]!.special !== 'bomb') e++; if (t && e - r >= 3) { const cells: Tile[] = []; for (let i = r; i < e; i++) cells.push(this.grid[i][c]!); out.push({ cells, dir: 'v' }) } r = Math.max(e, r + 1) } }
    return out
  }
  private swapCells(a: Tile, b: Tile) { const { c: ac, r: ar } = a; this.grid[a.r][a.c] = b; this.grid[b.r][b.c] = a; a.c = b.c; a.r = b.r; b.c = ac; b.r = ar }
  private findMove(): [Tile, Tile] | null {
    for (let r = 0; r < CRUSH_ROWS; r++) for (let c = 0; c < CRUSH_COLS; c++) {
      const a = this.grid[r]?.[c]; if (!a) continue
      for (const [dc, dr] of [[1, 0], [0, 1]]) { const b = this.at(c + dc, r + dr); if (!b) continue
        if (a.special === 'bomb' || b.special === 'bomb') return [a, b]
        this.swapCells(a, b); const ok = this.runs().length > 0; this.swapCells(a, b); if (ok) return [a, b] }
    }
    return null
  }

  /* ---------- animation helpers ---------- */
  private tw(o: any, k: string, b: number, d: number, ease = easeOut, delay = 0) { return new Promise<void>(res => { this.tweens.push({ o, k, a: o[k], b, t: -delay, d, ease, done: res }) }) }
  private wait(ms: number) { return new Promise<void>(res => { const o = { v: 0 }; this.tweens.push({ o, k: 'v', a: 0, b: 1, t: 0, d: ms / 1000, ease: x => x, done: res }) }) }
  private cx(c: number) { return PAD + (c + 0.5) * CELL } private cy(r: number) { return PAD + (r + 0.5) * CELL }
  private sparks(c: number, r: number, color: string, n = 9) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; const s = 40 + Math.random() * 150; this.particles.push({ x: this.cx(c), y: this.cy(r), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0, max: 0.35 + Math.random() * 0.4, r: 1.6 + Math.random() * 2.8, color }) } }
  private intro() { for (const row of this.grid) for (const t of row) if (t) { t.y = t.r - CRUSH_ROWS - 1; this.tw(t, 'y', t.r, 0.55, easeBounce, t.c * 0.03 + (CRUSH_ROWS - t.r) * 0.035) } }

  /* ---------- input ---------- */
  private cellAt(e: PointerEvent) { const rc = this.canvas.getBoundingClientRect(); const x = (e.clientX - rc.left) / this.scale; const y = (e.clientY - rc.top) / this.scale; return { c: Math.floor((x - PAD) / CELL), r: Math.floor((y - PAD) / CELL), x, y } }
  private onDown = (e: PointerEvent) => {
    if (this.busy || this.over) return
    const p = this.cellAt(e); const t = this.at(p.c, p.r); if (!t) return
    this.idle = 0; this.hintTiles = []
    if (this.armed) { this.armed = false; this.selected = null; this.burstAt(t); return }
    if (this.selected && this.selected !== t && Math.abs(this.selected.c - t.c) + Math.abs(this.selected.r - t.r) === 1) { const a = this.selected; this.selected = null; this.trySwap(a, t); return }
    this.down = { tile: t, x: p.x, y: p.y, id: e.pointerId }; this.selected = t
    try { this.canvas.setPointerCapture(e.pointerId) } catch {}
  }
  private onMove = (e: PointerEvent) => {
    if (!this.down || this.down.id !== e.pointerId || this.busy) return
    const p = this.cellAt(e); const dx = p.x - this.down.x; const dy = p.y - this.down.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.38) return
    const t = this.down.tile; const other = Math.abs(dx) > Math.abs(dy) ? this.at(t.c + Math.sign(dx), t.r) : this.at(t.c, t.r + Math.sign(dy))
    this.down = null; this.selected = null
    if (other) this.trySwap(t, other)
  }
  private onUp = (e: PointerEvent) => { if (this.down?.id === e.pointerId) this.down = null }
  private onCancel = () => { this.down = null }

  /* ---------- moves ---------- */
  private async trySwap(a: Tile, b: Tile) {
    if (this.busy || this.over || this.moves <= 0) return
    this.busy = true; this.hud(); this.o.sfx.swap()
    this.swapCells(a, b)
    await Promise.all([this.tw(a, 'x', a.c, 0.16), this.tw(a, 'y', a.r, 0.16), this.tw(b, 'x', b.c, 0.16), this.tw(b, 'y', b.r, 0.16)])
    const bombSwap = a.special === 'bomb' || b.special === 'bomb'
    const specials = !!a.special && !!b.special
    if (!bombSwap && !specials && this.runs().length === 0) {
      this.o.sfx.bad(); this.swapCells(a, b)
      await Promise.all([this.tw(a, 'x', a.c, 0.16), this.tw(a, 'y', a.r, 0.16), this.tw(b, 'x', b.c, 0.16), this.tw(b, 'y', b.r, 0.16)])
      this.busy = false; this.hud(); return
    }
    this.moves--; let chain = 0
    if (bombSwap) {
      chain = 1; const bomb = a.special === 'bomb' ? a : b; const other = bomb === a ? b : a
      const set = new Set<Tile>([bomb]); if (other.special === 'bomb') { for (const row of this.grid) for (const t of row) if (t) set.add(t) } else for (const row of this.grid) for (const t of row) if (t && t.type === other.type) set.add(t)
      this.o.sfx.blast(); this.shakeT = 0.3; await this.clear(set, chain, null)
    } else if (specials) { chain = 1; await this.clear(new Set([a, b]), chain, null) }
    await this.cascade(chain, [a, b])
    if (!this.findMove() && this.moves > 0) await this.shuffle()
    this.busy = false; this.hud()
    if (this.moves <= 0) this.finish()
  }

  private async cascade(chain: number, pivots: Tile[]) {
    await this.drop() // fill any holes left by a special swap before looking for matches
    for (;;) {
      const runs = this.runs(); if (!runs.length) break
      chain++; this.maxChain = Math.max(this.maxChain, chain)
      // merge runs that share a tile so L and T shapes count as one group
      const groups: { cells: Set<Tile>; h: number; v: number; maxLen: number }[] = []
      for (const run of runs) { let g = groups.find(x => run.cells.some(t => x.cells.has(t))); if (!g) { g = { cells: new Set(), h: 0, v: 0, maxLen: 0 }; groups.push(g) } run.cells.forEach(t => g!.cells.add(t)); if (run.dir === 'h') g.h++; else g.v++; g.maxLen = Math.max(g.maxLen, run.cells.length) }
      const set = new Set<Tile>(); const spawn: { tile: Tile; special: Special }[] = []
      for (const g of groups) {
        const cells = [...g.cells]; let special: Special = ''
        if (g.maxLen >= 5) special = 'bomb'; else if (g.h && g.v) special = 'burst'; else if (g.maxLen === 4) special = g.h ? 'row' : 'col'
        const pivot = special ? (cells.find(t => pivots.includes(t)) ?? cells[Math.floor(cells.length / 2)]) : null
        cells.forEach(t => { if (t !== pivot) set.add(t) })
        if (pivot && special) spawn.push({ tile: pivot, special })
      }
      this.o.sfx.match(chain)
      await this.clear(set, chain, spawn)
      await this.drop()
      pivots = []
    }
    if (chain >= 3) this.texts.push({ x: CRUSH_W / 2, y: CRUSH_H / 2, text: chain >= 5 ? 'RADIANT' : chain === 4 ? 'GLOWING' : 'LOVELY', life: 1.2, size: 26 })
  }

  /** Clear a set of tiles, firing any special tiles inside it, then turn pivots into specials. */
  private async clear(set: Set<Tile>, chain: number, spawn: { tile: Tile; special: Special }[] | null) {
    const queue = [...set]; const keep = new Set((spawn ?? []).map(s => s.tile))
    while (queue.length) {
      const t = queue.pop()!; if (!t.special || keep.has(t)) continue
      const add = (x: Tile | null) => { if (x && !set.has(x) && !keep.has(x)) { set.add(x); queue.push(x) } }
      if (t.special === 'row') { for (let c = 0; c < CRUSH_COLS; c++) add(this.at(c, t.r)); this.beams.push({ kind: 'row', i: t.r, life: 0.35 }) }
      else if (t.special === 'col') { for (let r = 0; r < CRUSH_ROWS; r++) add(this.at(t.c, r)); this.beams.push({ kind: 'col', i: t.c, life: 0.35 }) }
      else if (t.special === 'burst') { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) add(this.at(t.c + dc, t.r + dr)) }
      else if (t.special === 'bomb') { const counts = new Array(CRUSH_TYPES.length).fill(0); for (const row of this.grid) for (const x of row) if (x && x.special !== 'bomb') counts[x.type]++; const top = counts.indexOf(Math.max(...counts)); for (const row of this.grid) for (const x of row) if (x && x.type === top) add(x) }
      this.o.sfx.blast(); this.shakeT = 0.22
    }
    const n = set.size; if (!n) return
    const gain = n * 30 * Math.max(1, chain) + (n > 3 ? (n - 3) * 20 : 0)
    this.score += gain; this.cleared += n
    let sx = 0, sy = 0; for (const t of set) { sx += this.cx(t.c); sy += this.cy(t.r); this.sparks(t.c, t.r, COLORS[t.type] ?? '#fff', t.special ? 14 : 7) }
    this.texts.push({ x: Math.min(CRUSH_W - 40, Math.max(40, sx / n)), y: sy / n, text: `+${gain}`, life: 0.9, size: chain > 1 ? 20 : 16 })
    this.hud()
    await Promise.all([...set].map(t => Promise.all([this.tw(t, 'scale', 0.05, 0.2, easeIn), this.tw(t, 'alpha', 0, 0.2, easeIn)])))
    for (const t of set) if (this.grid[t.r][t.c] === t) this.grid[t.r][t.c] = null
    for (const s of spawn ?? []) { s.tile.special = s.special; if (s.special === 'bomb') s.tile.type = -1; s.tile.scale = 1.35; this.tw(s.tile, 'scale', 1, 0.3, easeBounce); this.sparks(s.tile.c, s.tile.r, '#fff3c4', 16) }
  }

  private async drop() {
    const moves: Promise<void>[] = []
    for (let c = 0; c < CRUSH_COLS; c++) {
      let write = CRUSH_ROWS - 1
      for (let r = CRUSH_ROWS - 1; r >= 0; r--) { const t = this.grid[r][c]; if (!t) continue; if (r !== write) { this.grid[write][c] = t; this.grid[r][c] = null; const dist = write - r; t.r = write; moves.push(this.tw(t, 'y', write, 0.14 + dist * 0.055, easeBounce)) } write-- }
      let n = 0
      for (let r = write; r >= 0; r--) { const t = this.make(this.randType(), c, r); n++; t.y = -n; this.grid[r][c] = t; moves.push(this.tw(t, 'y', r, 0.16 + (r + n) * 0.05, easeBounce)) }
    }
    if (moves.length) await Promise.all(moves)
  }

  private async shuffle() {
    this.texts.push({ x: CRUSH_W / 2, y: CRUSH_H / 2, text: 'SHUFFLE', life: 1.1, size: 22 })
    for (let attempt = 0; attempt < 30; attempt++) {
      const tiles = this.grid.flat().filter(Boolean) as Tile[]
      for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); const ta = tiles[i].type, sa = tiles[i].special; tiles[i].type = tiles[j].type; tiles[i].special = tiles[j].special; tiles[j].type = ta; tiles[j].special = sa }
      if (!this.runs().length && this.findMove()) break
    }
    await Promise.all((this.grid.flat().filter(Boolean) as Tile[]).map(t => { t.scale = 0.2; return this.tw(t, 'scale', 1, 0.3, easeOut) }))
  }

  /* ---------- power-ups ---------- */
  /** Add moves to this board. */
  addMoves(n: number) { if (this.over) return false; this.moves += n; this.texts.push({ x: CRUSH_W / 2, y: CRUSH_H / 2, text: `+${n} MOVES`, life: 1.2, size: 24 }); this.hud(); return true }
  /** Arm the Glow burst: the next piece tapped clears the 3 by 3 around it, without using a move. */
  armBurst() { if (this.busy || this.over) return false; this.armed = true; this.selected = null; this.hud(); return true }
  private async burstAt(t: Tile) {
    this.busy = true; this.hud(); this.o.onBurstUsed?.()
    const set = new Set<Tile>(); for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const x = this.at(t.c + dc, t.r + dr); if (x) set.add(x) }
    this.o.sfx.blast(); this.shakeT = 0.3
    await this.clear(set, 1, null); await this.cascade(1, [])
    if (!this.findMove() && this.moves > 0) await this.shuffle()
    this.busy = false; this.hud()
  }

  hint() { if (this.busy || this.over) return; const m = this.findMove(); if (m) { this.hintTiles = m; this.idle = 0 } }

  private finish() { if (this.over) return; this.over = true; this.o.sfx.win(); this.hud(); window.setTimeout(() => this.o.onEnd({ score: this.score, movesUsed: this.o.moves - this.moves, maxChain: this.maxChain, cleared: this.cleared }), 650) }
  private hud() { this.o.onHud({ score: this.score, moves: this.moves, chain: this.maxChain, busy: this.busy, armed: this.armed, over: this.over }) }

  resize = () => { const rect = this.canvas.getBoundingClientRect(); if (!rect.width) return; this.dpr = Math.min(3, window.devicePixelRatio || 1); this.scale = rect.width / CRUSH_W; this.canvas.width = Math.round(rect.width * this.dpr); this.canvas.height = Math.round(rect.width * (CRUSH_H / CRUSH_W) * this.dpr) }
  destroy() { cancelAnimationFrame(this.raf); const c = this.canvas; c.removeEventListener('pointerdown', this.onDown); c.removeEventListener('pointermove', this.onMove); c.removeEventListener('pointerup', this.onUp); c.removeEventListener('pointercancel', this.onCancel) }

  /* ---------- loop and drawing ---------- */
  private loop = (now: number) => {
    const dt = Math.min(0.034, (now - this.last) / 1000); this.last = now; this.time += dt
    for (const t of this.tweens) { t.t += dt; if (t.t < 0) continue; const p = Math.min(1, t.t / t.d); t.o[t.k] = t.a + (t.b - t.a) * t.ease(p); if (p >= 1) { t.o[t.k] = t.b; t.done?.(); t.done = undefined; t.t = Infinity } }
    this.tweens = this.tweens.filter(t => t.t !== Infinity)
    for (const p of this.particles) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt }
    this.particles = this.particles.filter(p => p.life < p.max)
    for (const t of this.texts) { t.life -= dt; t.y -= 30 * dt } this.texts = this.texts.filter(t => t.life > 0)
    for (const b of this.beams) b.life -= dt; this.beams = this.beams.filter(b => b.life > 0)
    if (this.shakeT > 0) this.shakeT -= dt
    if (!this.busy && !this.over) { this.idle += dt; if (this.idle > 7 && !this.hintTiles.length) { const m = this.findMove(); if (m) this.hintTiles = m } }
    this.draw()
    this.raf = requestAnimationFrame(this.loop)
  }

  private rr(x: number, y: number, w: number, h: number, r: number) { const g = this.ctx; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }

  private draw() {
    const g = this.ctx; const k = this.dpr * this.scale
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, CRUSH_W, CRUSH_H)
    const sh = this.shakeT > 0 ? (Math.random() - 0.5) * 6 : 0
    g.save(); g.translate(sh, sh * 0.6)
    g.fillStyle = '#efe4d8'; this.rr(0, 0, CRUSH_W, CRUSH_H, 10); g.fill()
    for (let r = 0; r < CRUSH_ROWS; r++) for (let c = 0; c < CRUSH_COLS; c++) { g.fillStyle = (r + c) % 2 ? '#fbf7f2' : '#ffffff'; this.rr(PAD + c * CELL + 1.5, PAD + r * CELL + 1.5, CELL - 3, CELL - 3, 7); g.fill() }
    // clip tiles to the board so falling pieces appear from the top edge
    g.save(); this.rr(PAD, PAD, CRUSH_W - PAD * 2, CRUSH_H - PAD * 2, 7); g.clip()
    for (const b of this.beams) { g.fillStyle = `rgba(255,236,170,${b.life * 2.4})`; if (b.kind === 'row') g.fillRect(PAD, PAD + b.i * CELL + CELL * 0.2, CRUSH_W - PAD * 2, CELL * 0.6); else g.fillRect(PAD + b.i * CELL + CELL * 0.2, PAD, CELL * 0.6, CRUSH_H - PAD * 2) }
    for (const row of this.grid) for (const t of row) if (t) this.tile(t)
    g.restore()
    for (const p of this.particles) { g.globalAlpha = 1 - p.life / p.max; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.28); g.fill() }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const tx of this.texts) { g.globalAlpha = Math.min(1, tx.life * 2.2); g.font = `600 ${tx.size}px Jost, system-ui, sans-serif`; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(tx.text, tx.x, tx.y); g.fillStyle = '#5c361f'; g.fillText(tx.text, tx.x, tx.y) }
    g.globalAlpha = 1; g.restore()
  }

  private tile(t: Tile) {
    const g = this.ctx; const x = PAD + (t.x + 0.5) * CELL; const y = PAD + (t.y + 0.5) * CELL
    const hinting = this.hintTiles.includes(t); const sel = this.selected === t
    const s = CELL * 0.8 * t.scale * (hinting ? 1 + Math.sin(this.time * 7) * 0.07 : 1) * (sel ? 1.08 : 1)
    g.save(); g.globalAlpha = t.alpha; g.translate(x, y)
    if (sel) { g.strokeStyle = '#7a4a2c'; g.lineWidth = 2; this.rr(-CELL / 2 + 2.5, -CELL / 2 + 2.5, CELL - 5, CELL - 5, 7); g.stroke() }
    if (t.special === 'bomb') {
      g.rotate(Math.sin(this.time * 2) * 0.12); const im = this.o.sprites['t-gem']; g.shadowColor = 'rgba(160,90,255,.8)'; g.shadowBlur = 12
      if (im) g.drawImage(im, -s / 2, -s / 2, s, s); else { g.fillStyle = '#9b5cf0'; g.beginPath(); g.arc(0, 0, s * 0.4, 0, 6.28); g.fill() }
    } else {
      const im = this.o.sprites[CRUSH_TYPES[t.type]]
      if (t.special) { g.shadowColor = 'rgba(255,205,90,.95)'; g.shadowBlur = 12 + Math.sin(this.time * 6) * 4 }
      if (im) g.drawImage(im, -s / 2, -s / 2, s, s); else { g.fillStyle = COLORS[t.type]; g.beginPath(); g.arc(0, 0, s * 0.4, 0, 6.28); g.fill() }
      g.shadowBlur = 0
      if (t.special === 'row' || t.special === 'col') { g.rotate(t.special === 'col' ? Math.PI / 2 : 0); g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = 'rgba(122,74,44,.9)'; g.lineWidth = 1; const a = s * 0.46, h = s * 0.13; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * a, 0); g.lineTo(d * (a - h * 1.3), -h); g.lineTo(d * (a - h * 1.3), h); g.closePath(); g.fill(); g.stroke() } g.fillRect(-a + h * 1.3, -1.6, (a - h * 1.3) * 2, 3.2) }
      if (t.special === 'burst') { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, s * 0.5, this.time * 2, this.time * 2 + 4.6); g.stroke(); g.strokeStyle = 'rgba(122,74,44,.8)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, s * 0.5 + 1.8, this.time * 2, this.time * 2 + 4.6); g.stroke() }
    }
    g.restore()
  }
}
