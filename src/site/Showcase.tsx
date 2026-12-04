import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '@/store/store'
import { productById, money } from '@/data/products'
import { asset } from '@/lib/asset'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const FRAMES = 40, COLS = 8, CW = 344, CH = 660
const BENEFITS: [string, string, string][] = [
  ['99.99%', 'Pure vitamin C', 'Brightens and defends by day'],
  ['60.9%', 'Birch sap', 'A hydrating base in place of water'],
  ['3%', 'Patented niacinamide', 'Evens tone and refines pores'],
  ['5', 'Ceramides', 'Keeps the barrier steady'],
]

/* Pinned scroll sequence: the serum starts at the side, travels to the centre while it turns
   through a real 360-degree turntable, then its benefits open around it with a way to buy. */
export function SpinShowcase() {
  const { actions } = useStore(); const p = productById('serum')!
  const root = useRef<HTMLElement>(null); const stage = useRef<HTMLDivElement>(null); const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = root.current, st = stage.current, cv = canvas.current; if (!el || !st || !cv) return
    const ctx = cv.getContext('2d')!; const sheet = new Image(); let ready = false; let last = -1; let raf = 0
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    cv.width = CW; cv.height = CH
    const paint = (f: number) => { if (!ready || f === last) return; last = f; ctx.clearRect(0, 0, CW, CH); ctx.drawImage(sheet, (f % COLS) * CW, Math.floor(f / COLS) * CH, CW, CH, 0, 0, CW, CH) }
    const update = () => {
      raf = 0
      if (reduce) { el.classList.add('still'); for (const k of ['--m', '--o', '--c']) el.style.setProperty(k, '1'); for (let i = 0; i < 4; i++) el.style.setProperty(`--b${i}`, '1'); paint(0); return }
      const r = el.getBoundingClientRect(); const top = parseFloat(getComputedStyle(st).top) || 0; const total = r.height - st.offsetHeight
      const pr = total > 0 ? clamp((top - r.top) / total) : 0
      el.style.setProperty('--m', clamp(pr / 0.42).toFixed(4))          // travel from the side to the centre
      el.style.setProperty('--o', clamp((pr - 0.1) / 0.24).toFixed(4))  // intro copy fades away
      for (let i = 0; i < 4; i++) el.style.setProperty(`--b${i}`, clamp((pr - 0.44 - i * 0.075) / 0.1).toFixed(4))
      el.style.setProperty('--c', clamp((pr - 0.8) / 0.12).toFixed(4))  // call to action
      // two full turns across the sequence, landing label-forward at the centre and again at the end
      paint(Math.round(pr * FRAMES * 2) % FRAMES)
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    sheet.onload = () => { ready = true; last = -1; update() }
    sheet.src = asset('/images/k7/serum-spin.webp')
    update(); window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [])
  return <section ref={root} className="spin" aria-label={`${p.name}: benefits`}>
    <div ref={stage} className="spin-stage">
      <div className="spin-intro"><p className="k-count"><b>03</b><i />The day serum</p><h2>Turn it<br />around.</h2><p>{p.name}. Every percentage is printed on the bottle, so you know what you are choosing.</p></div>
      <div className="spin-bottle"><canvas ref={canvas} role="img" aria-label={`${p.name} rotating`} /></div>
      <ul className="spin-benefits">{BENEFITS.map(([num, name, text], i) => <li key={name} className={i % 2 ? 'r' : 'l'} style={{ ['--b' as any]: `var(--b${i})` }}><b>{num}</b><span>{name}</span><small>{text}</small></li>)}</ul>
      <div className="spin-cta"><div><small>{p.tagline}</small><b>{p.name}</b></div><button className="btn btn-primary" onClick={() => actions.addToCart(p.id)}>Add to bag — {money(p.price)}</button><Link to={`/product/${p.slug}`} className="t-link">View product</Link></div>
    </div>
  </section>
}

const ROWS: [string, string, string, boolean][] = [
  ['How it is used', 'Applied at home in minutes, morning and night.', 'Booked, travelled to and carried out in clinic.', true],
  ['Comfort', 'No needles and no downtime.', 'Needles and numbing cream, with redness or swelling possible for days.', false],
  ['Consistency', 'Daily care that builds, week after week.', 'A session every few weeks to keep it up.', false],
  ['What is inside', 'Percentages printed on every bottle, from 99.99% pure vitamin C to 1010 PPM Korean salmon PDRN.', 'Depends on the clinic and the product it stocks.', true],
  ['Guidance', 'A skin diagnostic, routine builder and reminders in the member app.', 'Advice at the appointment, then you are on your own until the next one.', true],
  ['Cost', 'From S$58 a product. The Essential 3 is S$265.', 'Often several hundred dollars a session.', false],
  ['Rewards', 'Glow Points on every order and daily habit.', 'Rarely any.', false],
]
const Tick = ({ on }: { on: boolean }) => <span className={`cmp-ic ${on ? 'on' : ''}`} aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">{on ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M7 7l10 10M17 7L7 17" />}</svg></span>

/* Comparison table: Kessora's at-home PDRN care beside in-clinic skin booster treatments. */
export function CompareTable() {
  return <section className="t-section cmp"><div className="t-wide">
    <h2 className="t-title">Kessora or the clinic</h2>
    <p className="cmp-sub">PDRN is best known from in-clinic skin boosters. Kessora puts it into care you use at home.</p>
    <div className="cmp-table" role="table">
      <div className="cmp-row head" role="row"><div role="columnheader" /><div className="cmp-us" role="columnheader"><b>Kessora</b><span>PDRN skincare at home</span></div><div role="columnheader"><b>Clinic skin boosters</b><span>Injected treatments, in clinic</span></div></div>
      {ROWS.map(([label, us, them, themOk]) => <div key={label} className="cmp-row" role="row"><div className="cmp-label" role="rowheader">{label}</div><div className="cmp-us" role="cell"><Tick on /><p>{us}</p></div><div role="cell"><Tick on={themOk} /><p>{them}</p></div></div>)}
      <div className="cmp-row foot" role="row"><div /><div className="cmp-us"><Link to="/product/the-essential-3" className="btn btn-primary">Begin with the Essential 3</Link></div><div /></div>
    </div>
    <p className="cmp-note">Kessora is cosmetic skincare. It is not a medical treatment and does not replace one. Clinic details are general and vary by provider. Individual results vary.</p>
  </div></section>
}
