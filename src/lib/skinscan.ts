import { asset } from '@/lib/asset'

/* Skin Scan: everything here runs on the phone. The selfie is never uploaded.
   A small face-finding model (run locally in the browser) locates the eyes, nose and mouth, so the
   scan can read the forehead and cheeks and leave brows, eyes and lips out of it.
   The four scores are measured from the pixels of the photo. They are estimates of how the skin
   looks in this picture, not clinical measurements, and lighting affects them. */

export const SCAN_W = 420
export const SCAN_H = 525
/** The oval the member lines their face up with, as fractions of the frame. */
export const OVAL = { cx: 0.5, cy: 0.47, rx: 0.36, ry: 0.4 }

export type MetricKey = 'radiance' | 'evenness' | 'smoothness' | 'calm'
export type ScanScores = Record<MetricKey, number>
export const METRICS: { key: MetricKey; label: string; what: string; low: string; products: string[] }[] = [
  { key: 'radiance', label: 'Radiance', what: 'How bright and lit the skin looks', low: 'Skin looks a little flat in this light.', products: ['serum', 'essence'] },
  { key: 'evenness', label: 'Even tone', what: 'How free of marks and patches it is', low: 'Some marks and patchiness are showing.', products: ['serum', 'essence'] },
  { key: 'smoothness', label: 'Smoothness', what: 'How fine the surface texture looks', low: 'Surface texture is showing.', products: ['sculpt-serum', 'renew-serum'] },
  { key: 'calm', label: 'Calm', what: 'How little redness shows', low: 'Some redness is showing.', products: ['cleanser', 'cream'] },
]
export interface ScanResult { ok: true; scores: ScanScores; goal: ScanScores; overall: number; goalOverall: number; now: string; after: string; located: boolean }
export interface ScanError { ok: false; error: string }
type Pt = [number, number]
export interface Face { eyeA: Pt; eyeB: Pt; nose: Pt; mouth: Pt }

const clamp = (v: number, a = 0, b = 100) => Math.min(b, Math.max(a, v))
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/* ---------- face finder (MediaPipe BlazeFace, on device) ---------- */
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm'
let detector: Promise<any> | null = null
/** Start loading the face finder. Safe to call early and often. */
export function loadFaceFinder() {
  if (!detector) detector = (async () => {
    const v = await import('@mediapipe/tasks-vision')
    const files = await v.FilesetResolver.forVisionTasks(WASM)
    return v.FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: asset('/models/blaze_face_short_range.tflite'), delegate: 'CPU' }, runningMode: 'IMAGE', minDetectionConfidence: 0.55 })
  })().catch(e => { detector = null; throw e })
  return detector
}
/** Returns the face, null when there is no face in the frame, or 'unavailable' when the finder could not load. */
export async function findFace(frame: HTMLCanvasElement): Promise<Face | null | 'unavailable'> {
  let det: any
  try { det = await Promise.race([loadFaceFinder(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000))]) } catch { return 'unavailable' }
  try {
    const res = det.detect(frame); const faces = (res?.detections ?? []).filter((f: any) => f.keypoints?.length >= 4)
    if (!faces.length) return null
    const f = faces.sort((a: any, b: any) => (b.boundingBox?.width ?? 0) - (a.boundingBox?.width ?? 0))[0]
    const p = (i: number): Pt => [f.keypoints[i].x * frame.width, f.keypoints[i].y * frame.height]
    return { eyeA: p(0), eyeB: p(1), nose: p(2), mouth: p(3) }
  } catch { return 'unavailable' }
}

/* ---------- pixel helpers ---------- */
function toLab(r: number, g: number, b: number): [number, number, number] {
  const f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) }
  const R = f(r), G = f(g), B = f(b)
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
  const h = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116
  const fx = h(x), fy = h(y), fz = h(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}
/** Separable box blur on one channel, repeated to approximate a Gaussian. Works in place on a copy. */
function blur(src: Float32Array, w: number, h: number, radius: number, passes = 3) {
  const a = Float32Array.from(src); const b = new Float32Array(src.length); const win = radius * 2 + 1
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) { let acc = 0; const row = y * w; for (let x = -radius; x <= radius; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[row + x] = acc / win; acc += a[row + Math.min(w - 1, x + radius + 1)] - a[row + Math.max(0, x - radius)] } }
    for (let x = 0; x < w; x++) { let acc = 0; for (let y = -radius; y <= radius; y++) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = acc / win; acc += b[Math.min(h - 1, y + radius + 1) * w + x] - b[Math.max(0, y - radius) * w + x] } }
  }
  return a
}

/** Draw any image or video frame into the fixed scan frame, centre-cropped. */
export function frameFrom(source: CanvasImageSource, sw: number, sh: number, mirror = false) {
  const c = document.createElement('canvas'); c.width = SCAN_W; c.height = SCAN_H
  const g = c.getContext('2d', { willReadFrequently: true })!
  const scale = Math.max(SCAN_W / sw, SCAN_H / sh); const dw = sw * scale, dh = sh * scale
  if (mirror) { g.translate(SCAN_W, 0); g.scale(-1, 1) }
  g.drawImage(source, (SCAN_W - dw) / 2, (SCAN_H - dh) / 2, dw, dh)
  return c
}

/**
 * Measure the skin in a frame.
 * `face` is the result of findFace: a Face, null (no face found) or 'unavailable' (finder did not load,
 * in which case the oval guide is trusted and features are excluded by colour alone).
 */
export function analyse(frame: HTMLCanvasElement, focus: MetricKey[] = [], face: Face | null | 'unavailable' = 'unavailable'): ScanResult | ScanError {
  if (face === null) return { ok: false, error: 'We could not find a face in the photo. Fit your face inside the oval, facing the light, and try again.' }
  const W = SCAN_W, H = SCAN_H; const g = frame.getContext('2d', { willReadFrequently: true })!
  const d = g.getImageData(0, 0, W, H).data; const N = W * H
  const located = face !== 'unavailable'
  let ex = OVAL.cx * W, ey = OVAL.cy * H, erx = OVAL.rx * W, ery = OVAL.ry * H
  let eyeD = 0; let zones: { c: Pt; rx: number; ry: number }[] = []; let guards: { c: Pt; r: number }[] = []
  if (located) {
    const f = face as Face; eyeD = dist(f.eyeA, f.eyeB)
    if (eyeD < W * 0.16) return { ok: false, error: 'Your face is too far away. Move closer so it fills the oval.' }
    if (eyeD > W * 0.62) return { ok: false, error: 'Your face is too close. Move back a little so it fits the oval.' }
    const mid: Pt = [(f.eyeA[0] + f.eyeB[0]) / 2, (f.eyeA[1] + f.eyeB[1]) / 2]
    if (Math.abs(mid[0] - W / 2) > W * 0.24 || mid[1] < H * 0.14 || mid[1] > H * 0.66) return { ok: false, error: 'Centre your face in the oval and try again.' }
    const down: Pt = [(f.mouth[0] - mid[0]) / Math.max(1, dist(f.mouth, mid)), (f.mouth[1] - mid[1]) / Math.max(1, dist(f.mouth, mid))]
    const at = (p: Pt, k: number, side = 0): Pt => [p[0] + down[0] * k * eyeD - down[1] * side * eyeD, p[1] + down[1] * k * eyeD + down[0] * side * eyeD]
    ex = mid[0] + down[0] * eyeD * 0.45; ey = mid[1] + down[1] * eyeD * 0.45; erx = eyeD * 1.28; ery = eyeD * 1.8
    const left = f.eyeA[0] < f.eyeB[0] ? f.eyeA : f.eyeB, right = left === f.eyeA ? f.eyeB : f.eyeA
    // forehead and both cheeks: the flat, open areas of skin
    zones = [{ c: at(mid, -0.66), rx: eyeD * 0.6, ry: eyeD * 0.22 }, { c: at(left, 0.66), rx: eyeD * 0.3, ry: eyeD * 0.3 }, { c: at(right, 0.66), rx: eyeD * 0.3, ry: eyeD * 0.3 }]
    guards = [{ c: f.eyeA, r: eyeD * 0.36 }, { c: f.eyeB, r: eyeD * 0.36 }, { c: f.mouth, r: eyeD * 0.42 }]
  }

  const mask = new Uint8Array(N); const L = new Float32Array(N), A = new Float32Array(N)
  let inOval = 0, skin = 0, sR = 0, sG = 0, sB = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; const dx = (x - ex) / erx, dy = (y - ey) / ery; if (dx * dx + dy * dy > 1) continue
    inOval++
    const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]
    // skin test in YCbCr, which holds across light and deep skin tones
    const Y = 0.299 * r + 0.587 * gg + 0.114 * b, cb = 128 - 0.168736 * r - 0.331264 * gg + 0.5 * b, cr = 128 + 0.5 * r - 0.418688 * gg - 0.081312 * b
    if (Y < 42 || cb < 76 || cb > 131 || cr < 131 || cr > 180) continue
    const [l, a] = toLab(r, gg, b); L[i] = l; A[i] = a; mask[i] = 1; skin++; sR += r; sG += gg; sB += b
  }
  const coverage = inOval ? skin / inOval : 0
  if (coverage < 0.3) return { ok: false, error: 'Not enough skin is visible. Pull hair back, face the light and try again.' }

  // the area to measure: the zones when the face was located, otherwise the oval with features excluded by colour
  const core = new Uint8Array(N); let coreN = 0, sL = 0, sA = 0
  if (located) {
    for (const z of zones) for (let y = Math.max(0, Math.floor(z.c[1] - z.ry)); y < Math.min(H, z.c[1] + z.ry); y++) for (let x = Math.max(0, Math.floor(z.c[0] - z.rx)); x < Math.min(W, z.c[0] + z.rx); x++) {
      const i = y * W + x; const dx = (x - z.c[0]) / z.rx, dy = (y - z.c[1]) / z.ry
      if (dx * dx + dy * dy <= 1 && mask[i] && !core[i]) { core[i] = 1; coreN++; sL += L[i]; sA += A[i] }
    }
  } else {
    const softM = blur(Float32Array.from(mask), W, H, 4, 2)
    for (let i = 0; i < N; i++) if (mask[i] && softM[i] > 0.93) { core[i] = 1; coreN++; sL += L[i]; sA += A[i] }
  }
  if (coreN < 1500) return { ok: false, error: 'We could not read enough skin on your forehead and cheeks. Pull hair back and try again.' }
  let mL = sL / coreN, mA = sA / coreN
  // drop anything much darker or redder than the skin itself: stray hair, brows, shadow edges, lips
  for (let i = 0; i < N; i++) if (core[i] && (L[i] < mL - 13 || A[i] > mA + 10)) { core[i] = 0; coreN--; sL -= L[i]; sA -= A[i] }
  mL = sL / coreN; mA = sA / coreN

  // normalised blur: averages only over skin, so edges do not leak in
  const nblur = (src: Float32Array, r: number) => { const num = new Float32Array(N), den = new Float32Array(N); for (let i = 0; i < N; i++) if (mask[i]) { num[i] = src[i]; den[i] = 1 } const bn = blur(num, W, H, r, 2), bd = blur(den, W, H, r, 2); for (let i = 0; i < N; i++) bn[i] = bd[i] > 0.05 ? bn[i] / bd[i] : src[i]; return bn }
  const Lf = nblur(L, 2), Lm = nblur(L, 11), Af = nblur(A, 2), Am = nblur(A, 11)
  let texture = 0, spotL = 0, spotA = 0, bright = 0, red = 0
  for (let i = 0; i < N; i++) {
    if (!core[i]) continue
    texture += Math.abs(L[i] - Lf[i])          // finest detail: pores, flakes, fine lines
    spotL += Math.abs(Lf[i] - Lm[i])           // spot-sized light and dark marks, ignoring broad shading
    spotA += Math.abs(Af[i] - Am[i])           // spot-sized colour marks
    if (L[i] > mL + 8) bright++
    if (A[i] > mA + 4) red++
  }
  texture /= coreN; spotL /= coreN; spotA /= coreN; const brightF = bright / coreN, redF = red / coreN
  if (import.meta.env.DEV) (window as any).__scanRaw = { mL, mA, texture, spotL, spotA, brightF, redF, coverage, coreN, located }

  const scores: ScanScores = {
    radiance: Math.round(clamp(42 + (mL - 54) * 1.2 + brightF * 110, 22, 96)),
    evenness: Math.round(clamp(112 - spotL * 30 - spotA * 44, 22, 96)),
    smoothness: Math.round(clamp(110 - texture * 36, 22, 96)),
    calm: Math.round(clamp(100 - redF * 230 - Math.max(0, mA - 17) * 1.5, 22, 96)),
  }
  // a goal is a target to work toward, set from where the skin is today and what the member chose to focus on
  const goal = Object.fromEntries((Object.keys(scores) as MetricKey[]).map(k => [k, Math.round(Math.min(95, Math.max(scores[k] + 8, scores[k] + (100 - scores[k]) * (focus.includes(k) ? 0.62 : 0.42))))])) as ScanScores
  const avg = (s: ScanScores) => Math.round((s.radiance + s.evenness + s.smoothness + s.calm) / 4)

  /* Goal illustration: soften fine texture, even out marks and lift brightness, inside the skin only.
     Eyes and mouth are left sharp. */
  const soft = blur(Float32Array.from(mask), W, H, 5, 2)
  if (located) for (const gd of guards) for (let y = Math.max(0, Math.floor(gd.c[1] - gd.r)); y < Math.min(H, gd.c[1] + gd.r); y++) for (let x = Math.max(0, Math.floor(gd.c[0] - gd.r)); x < Math.min(W, gd.c[0] + gd.r); x++) {
    const t = Math.hypot(x - gd.c[0], (y - gd.c[1]) * 1.7) / gd.r; if (t < 1) soft[y * W + x] *= Math.min(1, Math.max(0, (t - 0.45) / 0.55))
  }
  const ch = [0, 1, 2].map(c => { const f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = d[i * 4 + c]; return f })
  const fine = ch.map(f => blur(f, W, H, 3, 3)); const mid2 = ch.map(f => blur(f, W, H, 9, 2)); const broad = ch.map(f => blur(f, W, H, 26, 2))
  const out = new ImageData(new Uint8ClampedArray(d), W, H); const o = out.data
  for (let i = 0; i < N; i++) {
    const m = soft[i]; if (m < 0.02) continue
    for (let c = 0; c < 3; c++) {
      let v = ch[c][i]
      v += (fine[c][i] - v) * 0.62 * m                 // soften texture, keep some real detail
      v += (broad[c][i] - mid2[c][i]) * 0.5 * m        // fade spot-sized marks toward the surrounding skin
      v = v * (1 + 0.04 * m) + 3 * m                   // a little lift
      o[i * 4 + c] = v
    }
  }
  const outC = document.createElement('canvas'); outC.width = W; outC.height = H; outC.getContext('2d')!.putImageData(out, 0, 0)
  return { ok: true, scores, goal, overall: avg(scores), goalOverall: avg(goal), now: frame.toDataURL('image/jpeg', 0.86), after: outC.toDataURL('image/jpeg', 0.86), located }
}
