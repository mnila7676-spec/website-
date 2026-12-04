import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { ProductCard } from '@/components/ui'
import { useStore } from '@/store/store'
import { productById, money } from '@/data/products'
import { TAGLINES } from '@/data/club'
import { REVIEWS } from '@/data/community'
import { asset } from '@/lib/asset'
import { ZoomFilm } from '@/site/ZoomFilm'

const K = (f: string) => asset(`/images/k7/${f}.jpg`)

const SLIDES = [
  { img: 'hero', eyebrow: 'The Essential 3', title: 'Three steps. One considered routine.', body: 'PDRN Renewal Essence Spray, VC Glow Boost Dual-Action Serum and PDRN Bounce & Firm Cream.', cta: 'Shop the Essential 3', to: '/product/the-essential-3' },
  { img: 'collection', eyebrow: 'The Complete 7', title: 'The full Kessora ritual.', body: 'Seven Korean-made formulas built around salmon PDRN. Save 15% on the complete set.', cta: 'Shop the Complete 7', to: '/product/the-complete-7' },
  { img: 'model', eyebrow: 'PDRN Bounce & Firm Cream', title: 'Bounce back, every morning.', body: 'The cream that closes every routine: cushioned, firm to the touch, sealed in.', cta: 'Shop now', to: '/product/pdrn-bounce-firm-cream' },
]
const STRIP: [string, string][] = [['essential-3', 'Essential 3'], ['complete-7', 'Complete 7'], ['cream', 'Bounce Cream'], ['serum', 'VC Serum'], ['essence', 'Essence Spray'], ['sculpt-serum', 'Micro-Sculpt'], ['renew-serum', 'Youth-Activate'], ['eye-cream', 'Eye Cream'], ['cleanser', 'Cleanser']]
const RITUAL: [string, string, string, string][] = [
  ['ritual-1', '01', 'Cleanse', 'cleanser'],
  ['ritual-2', '02', 'Mist', 'essence'],
  ['ritual-3', '03', 'Treat', 'serum'],
  ['ritual-4', '04', 'Eyes', 'eye-cream'],
  ['ritual-5', '05', 'Seal', 'cream'],
]
const TESTIMONIALS = [
  { name: 'Chloe L.', role: 'Luminous member · Singapore', title: 'Micro-Sculpt Serum', text: 'The VA Firming Micro-Sculpt Serum changed my jawline in a month. The app keeps me honest with the routine, and the points paid for my facial.' },
  { name: 'Aisha R.', role: 'Radiant member · Kuala Lumpur', title: 'Bounce & Firm Cream', text: 'My skin stopped reacting to everything once I switched to the cleanser and the PDRN Bounce & Firm Cream. Calm within a week.' },
  { name: 'Sofia T.', role: 'Glow Ambassador', title: 'Refer & Glow', text: 'I have brought eight friends in. Not because of the points, because the routine works. The points are a lovely bonus.' },
  { name: 'Mei Lin W.', role: 'Glow member · Singapore', title: 'VC Glow Boost Serum', text: 'A few drops in the morning and my makeup sits better all day. No stinging, no pilling under sunscreen.' },
  { name: 'Hannah K.', role: 'Radiant member · Hong Kong', title: 'The Essential 3', text: 'Mist, serum, cream. Three steps I actually keep, and my skin looks more rested than it has in years.' },
  { name: 'Priya N.', role: 'Luminous member · Bangkok', title: 'Essence Spray', text: 'Finally hydration that survives humidity. I keep the PDRN mist on my desk and use it over makeup.' },
  { name: 'Grace T.', role: 'Glow member · Singapore', title: 'Routine Builder', text: 'Five steps, twice a day, and the app reminds me. My routine has never been this consistent.' },
  { name: 'Nadia S.', role: 'Radiant member · Tokyo', title: 'Youth-Activate Serum', text: 'Watching the blue beads burst is the best part of my evening. Skin feels bouncier after a month.' },
  { name: 'Jasmine O.', role: 'Glow member · Singapore', title: 'No Tox Eye Cream', text: 'The cooling tip wakes my eyes up before coffee does. It sits perfectly under concealer.' },
]

const Chevron = ({ dir }: { dir: 'left' | 'right' }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>

function Hero() {
  const [i, setI] = useState(0); const [paused, setPaused] = useState(false)
  useEffect(() => { if (paused) return; const t = window.setInterval(() => setI(x => (x + 1) % SLIDES.length), 6500); return () => clearInterval(t) }, [paused])
  const go = (d: number) => setI(x => (x + d + SLIDES.length) % SLIDES.length)
  return <section className="k7-hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel">
    {SLIDES.map((s, n) => <div key={s.img} className={`k-slide ${n === i ? 'on' : ''}`} aria-hidden={n !== i}>
      <div className="k-slide-copy"><p className="eyebrow">{s.eyebrow}</p><h1>{s.title}</h1><p>{s.body}</p><Link to={s.to} className="btn btn-primary" tabIndex={n === i ? 0 : -1}>{s.cta}</Link></div>
      <div className="k-slide-img"><img src={K(s.img)} alt="" /></div>
    </div>)}
    <button className="k-arrow prev" aria-label="Previous slide" onClick={() => go(-1)}><Chevron dir="left" /></button>
    <button className="k-arrow next" aria-label="Next slide" onClick={() => go(1)}><Chevron dir="right" /></button>
    <div className="k-dots">{SLIDES.map((s, n) => <button key={s.img} className={n === i ? 'on' : ''} aria-label={`Slide ${n + 1}`} onClick={() => setI(n)} />)}</div>
  </section>
}

const BA: { img: string; split: 'v' | 'h'; concern: string; product: string; weeks: string }[] = [
  { img: 'ba-1', split: 'v', concern: 'Tone and brightness', product: 'VC Glow Boost Dual-Action Serum', weeks: '4 weeks' },
  { img: 'ba-2', split: 'v', concern: 'Dry, flaky patches', product: 'PDRN Renewal Essence Spray', weeks: '4 weeks' },
  { img: 'ba-3', split: 'v', concern: 'Uneven tone', product: 'The Essential 3', weeks: '6 weeks' },
  { img: 'ba-4', split: 'v', concern: 'Fine lines and firmness', product: 'VA Firming Micro-Sculpt Serum', weeks: '8 weeks' },
  { img: 'ba-5', split: 'h', concern: 'Redness and texture', product: 'PDRN Bounce & Firm Cream', weeks: '4 weeks' },
  { img: 'ba-6', split: 'v', concern: 'Oil and congestion', product: 'PDRN Gentle Cleanser', weeks: '6 weeks' },
]

/* Before & after: a carousel of member selfie pairs, with a prompt to add your own */
function BeforeAfter() {
  const { state } = useStore()
  const row = useRef<HTMLDivElement>(null)
  const go = (d: number) => { const el = row.current; if (!el) return; const card = el.querySelector<HTMLElement>('.ba-card'); el.scrollBy({ left: d * ((card?.offsetWidth ?? 320) + 10), behavior: 'smooth' }) }
  return <section className="t-section ba"><div className="t-wide">
    <h2 className="t-title">Before &amp; after</h2>
    <div className="t-center ba-cta"><Link to={state.member ? '/account' : '/join'} className="btn btn-ghost ba-add">Add your own</Link></div>
    <div className="ba-wrap">
      <button className="k-arrow ba-arrow prev" aria-label="Previous results" onClick={() => go(-1)}><Chevron dir="left" /></button>
      <div className="ba-row" ref={row}>
        {BA.map(b => <figure key={b.img} className="ba-card"><div className={`ba-img ${b.split}`}><img src={K(b.img)} alt={`Before and after: ${b.concern}`} loading="lazy" /><span className="ba-tag before">Before</span><span className="ba-tag after">After · {b.weeks}</span></div><figcaption><b>{b.concern}</b><small>{b.product}</small></figcaption></figure>)}
      </div>
      <button className="k-arrow ba-arrow next" aria-label="Next results" onClick={() => go(1)}><Chevron dir="right" /></button>
    </div>
    <p className="ba-note">Sample images for this preview. Verified member photos replace them at launch. Individual results vary.</p>
  </div></section>
}

export function Home() {
  const { state, d } = useStore()
  const best = ['cream', 'serum', 'sculpt-serum'].map(id => productById(id)!)
  const rest = ['essence', 'renew-serum', 'eye-cream', 'cleanser'].map(id => productById(id)!)
  const sets = ['essential-3', 'complete-7'].map(id => productById(id)!)
  const review = REVIEWS.serum[0]
  return <div className="t-home">
    <Hero />

    {/* Quick strip */}
    <section className="k-strip"><div className="t-wide"><div className="k-strip-row">
      {STRIP.map(([id, label]) => { const p = productById(id)!; return <Link key={id} to={`/product/${p.slug}`} className="k-chip"><span><img src={p.image} alt="" loading="lazy" /></span><small>{label}</small></Link> })}
    </div></div></section>

    {/* Best sellers */}
    <section className="t-section tight"><div className="t-wide">
      <div className="k-head"><h2 className="t-title">Best sellers</h2><Link to="/shop?sort=best" className="t-link">View all</Link></div>
      <div className="k-best">
        <Link to="/shop" className="k-promo"><div className="k-promo-copy"><h3>Now trending:<br />Korean PDRN <em>skincare</em></h3></div><img src={K('trend')} alt="" loading="lazy" /><span className="k-promo-cta">View all</span></Link>
        {best.map(p => <ProductCard key={p.id} product={p} />)}
      </div>
    </div></section>

    {/* Holding the jar, zooming into the film */}
    <ZoomFilm />

    {/* Statement */}
    <section className="t-statement"><p className="eyebrow">Our formulations are</p><h2><span>Korean-made,</span><span>PDRN-powered,</span><span>personal from day one</span></h2></section>

    {/* Rest of the collection */}
    <section className="t-section tight"><div className="t-wide">
      <div className="k-head"><h2 className="t-title">Complete the seven</h2><Link to="/shop" className="t-link">Shop all</Link></div>
      <div className="pgrid four" style={{ marginTop: 28 }}>{rest.map(p => <ProductCard key={p.id} product={p} />)}</div>
    </div></section>

    {/* Ritual, step by step */}
    <section className="t-section"><div className="t-wide">
      <div className="k-head"><h2 className="t-title">The ritual, step by step</h2><Link to="/ritual" className="t-link">Build your routine</Link></div>
      <div className="k-ritual">
        {RITUAL.map(([img, num, step, id]) => { const p = productById(id)!; return <Link key={id} to={`/product/${p.slug}`} className="k-rit"><span className="k-rit-img"><img src={K(img)} alt={`${step}: ${p.name}`} loading="lazy" /><span className="k-rit-num">{num}</span></span><small>{step}</small><b>{p.name}</b></Link> })}
      </div>
    </div></section>

    {/* Sets */}
    <section className="t-section"><div className="t-wide">
      <div className="k-head"><h2 className="t-title">Two ways to begin</h2></div>
      <div className="k-sets">
        {sets.map(p => <Link key={p.id} to={`/product/${p.slug}`} className="k-set"><span className="k-set-img"><img src={p.id === 'essential-3' ? K('hero') : K('collection')} alt={p.name} loading="lazy" /></span><div className="k-set-copy"><small>{p.id === 'essential-3' ? 'A focused place to begin' : 'For a fuller skincare ritual'}</small><h3>{p.name}</h3><p>{p.includes?.length} products · {money(p.price)}{p.compareAt ? <s>{money(p.compareAt)}</s> : null}</p><span className="k-set-cta">Shop now</span></div></Link>)}
      </div>
    </div></section>

    {/* Diagnostic */}
    <section className="t-banner"><img src={K('ritual-3')} alt="" loading="lazy" /><div className="copy"><p className="eyebrow">Kessora skin diagnostic</p><h2>Understand your skin<br />and its complex needs.</h2><Link to="/skin-solutions" className="btn btn-outline">Begin diagnostic test</Link></div></section>

    {/* Glow Club */}
    <section className="t-section"><div className="t-wide t-club">
      <div>
        <p className="eyebrow">Glow Club membership</p>
        <h2>{TAGLINES.club}</h2>
        <ul>
          {[['01', '500 welcome Glow Points and 1-for-1 on your first eligible order'], ['02', 'Earn on orders, routines, learning, reviews and referrals'], ['03', 'Four levels: Glow, Radiant, Luminous and Glow Ambassador'], ['04', 'Rewards from coffee to a Japan experience, with a daily cap and full terms']].map(([n, t]) => <li key={n}><span>{n}</span>{t}</li>)}
        </ul>
        <div className="row" style={{ marginTop: 22 }}>{state.member ? <Link to="/glow-club" className="btn btn-primary">My Glow Club · {d.tier.short}</Link> : <Link to="/join" className="btn btn-primary">Join Glow Club</Link>}<Link to="/app" className="t-link">Open the member app</Link></div>
      </div>
      <img src={K('popup')} alt="Kessora Glow Club" loading="lazy" />
    </div></section>

    <BeforeAfter />

    {/* Reviews + testimonials: one black section */}
    <section className="t-testi-band"><div className="t-wide">
      <div className="t-reviews dark">
        <div className="big">4.8 out of 5 stars</div>
        <p className="sub">From over 1,200 verified reviews</p>
        <blockquote>“{review.text}”</blockquote>
        <p className="who">{review.name} — Verified purchase</p>
        <p className="about">About VC Glow Boost Dual-Action Serum</p>
      </div>
      <div className="t-testi-cols" style={{ marginTop: 48 }}>
        {[0, 1, 2].map(col => { const items = TESTIMONIALS.filter((_, i) => i % 3 === col); return <div key={col} className={`t-testi-col ${col === 1 ? 'down' : 'up'}`}><div className="t-testi-track">{[...items, ...items].map((t, i) => <div key={i} className="t-testi-card"><div className="stars">{[1, 2, 3, 4, 5].map(k => <Icon key={k} name="star" />)}</div><b>{t.title}</b><p>“{t.text}”</p><small>{t.name} — {t.role}</small></div>)}</div></div> })}
      </div>
      <div className="t-center"><Link to="/product/vc-glow-boost-dual-action-serum" className="t-link" style={{ color: '#fff' }}>See all reviews</Link></div>
    </div></section>

    {/* Philosophy */}
    <section className="t-section"><div className="t-wide t-philo">
      <div><p className="eyebrow" style={{ marginBottom: 14 }}>Our philosophy</p><p>Every product should have a clear place. Every recommendation should have a reason. And you should understand what you are choosing before you buy. Seven formulas, two routines: the Essential 3 to begin, the Complete 7 for a fuller ritual.</p></div>
      <div className="t-pillars">{[['Korean-made', 'Made with Korean manufacturing partners we chose and question closely.'], ['PDRN at the centre', 'Korean salmon PDRN runs through the cleanser, mist, serums and cream.'], ['Clear place, clear reason', 'Each step is explained on its product page, percentages included.'], ['Shaped by members', 'Founding members help decide what comes next through their feedback.']].map(([t, b]) => <div key={t}><b>{t}</b><small>{b}</small></div>)}</div>
    </div></section>
  </div>
}
