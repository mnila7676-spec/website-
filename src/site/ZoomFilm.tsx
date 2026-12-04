import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { asset } from '@/lib/asset'

const K = (f: string) => asset(`/images/k7/${f}.jpg`)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/* Pinned scroll sequence: the hand-held jar zooms in, a window opens over the jar
   and grows into the full-bleed "Skin in motion" film, which then plays. */
export function ZoomFilm() {
  const root = useRef<HTMLElement>(null); const stage = useRef<HTMLDivElement>(null); const vid = useRef<HTMLVideoElement>(null)
  const userPaused = useRef(false)
  const [paused, setPaused] = useState(false)
  const [still, setStill] = useState(false)
  useEffect(() => {
    const el = root.current, st = stage.current; if (!el || !st) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setStill(true); userPaused.current = true; setPaused(true); return }
    let raf = 0
    const update = () => {
      raf = 0
      const r = el.getBoundingClientRect(); const top = parseFloat(getComputedStyle(st).top) || 0
      const total = r.height - st.offsetHeight
      const p = total > 0 ? clamp((top - r.top) / total) : 0
      el.style.setProperty('--a', clamp(p / 0.5).toFixed(4))
      el.style.setProperty('--b', clamp((p - 0.2) / 0.42).toFixed(4))
      el.style.setProperty('--c', clamp((p - 0.66) / 0.18).toFixed(4))
      el.classList.toggle('film', p > 0.6)
      const v = vid.current
      if (v) { const want = p > 0.4 && r.bottom > 0 && r.top < window.innerHeight && !userPaused.current; if (want && v.paused) v.play().catch(() => {}); else if (!want && !v.paused) v.pause() }
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [])
  const toggle = () => { const v = vid.current; if (!v) return; if (v.paused) { userPaused.current = false; setPaused(false); v.play().catch(() => {}) } else { userPaused.current = true; setPaused(true); v.pause() } }
  const move = (e: React.PointerEvent) => { const st = stage.current; if (!st || e.pointerType !== 'mouse') return; const r = st.getBoundingClientRect(); st.style.setProperty('--mx', `${e.clientX - r.left}px`); st.style.setProperty('--my', `${e.clientY - r.top}px`) }
  const click = (e: React.MouseEvent) => { if (!root.current?.classList.contains('film') && !still) return; if ((e.target as HTMLElement).closest('a, button')) return; toggle() }
  return <section ref={root} className={`kz ${still ? 'still film' : ''}`} aria-label="Designed for your skin. Skin in motion.">
    <div ref={stage} className="kz-stage" onPointerMove={move} onClick={click}>
      <div className="kz-a">
        <img src={K('hold')} alt="A hand holding the PDRN Bounce & Firm Cream" />
        <div className="kz-copy"><p className="k-count"><b>01</b><i />The signature</p><h2>Designed<br />for your<br />skin.</h2><p>Thoughtfully chosen actives that work in harmony with your skin. Korean salmon PDRN, sealed into a cream that bounces back.</p><Link to="/product/pdrn-bounce-firm-cream" className="t-link">Discover benefits</Link></div>
      </div>
      <div className="kz-b">
        <div className="kz-film"><video ref={vid} src={asset('/videos/skin-in-motion.mp4')} poster={K('motion')} muted loop playsInline preload="metadata" aria-label="Applying the PDRN Bounce & Firm Cream" /></div>
        <div className="kz-copy film-copy"><p className="k-count"><b>02</b><i />A ritual, not a routine</p><h2>Skin<br />in motion.</h2><p>See the texture. Feel the care. Kessora in its purest form, morning and night.</p><button type="button" className="kz-watch" onClick={toggle}>{paused ? 'Play film' : 'Pause film'}<span aria-hidden="true">{paused ? '▶' : '❙❙'}</span></button></div>
        <div className="kz-cursor" aria-hidden="true"><span>{paused ? '▶' : '❙❙'}</span><i />{paused ? 'Play video' : 'Pause video'}</div>
      </div>
    </div>
  </section>
}
