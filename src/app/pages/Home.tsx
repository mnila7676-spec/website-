import React from 'react'
import { asset } from '@/lib/asset'
import { Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { ProductCard, TierBadge, Progress } from '@/components/ui'
import { ActivityCard } from '@/components/Ticker'
import { useStore } from '@/store/store'
import { PRODUCTS, BEST_SELLERS, STEPS, RITUALS, productById } from '@/data/products'
import { greeting, n } from '@/lib/format'
import { TodaySection, GlowCircle, YourRewards } from './Today'
import { PlayStrip } from './Play'
import { ScanCard } from './Scan'

export function AppHome() {
  const { state, d, actions } = useStore(); const m = state.member
  const best = BEST_SELLERS.map(id => PRODUCTS.find(p => p.id === id)!)
  const rec = m?.skinProfile ? PRODUCTS.filter(p => p.concerns.some(c => m.skinProfile!.concerns.includes(c)) && p.category !== 'minis').slice(0, 4) : best
  const todayLog = state.routineLog[new Date().toISOString().slice(0, 10)] ?? {}
  const serumOrder = state.orders.find(o => o.items.some(i => i.productId === 'serum' || productById(i.productId)?.includes?.includes('serum')))
  const daysLeft = serumOrder ? Math.max(0, 45 - Math.round((Date.now() - new Date(serumOrder.ts).getTime()) / 864e5)) : null
  return <div className="screen">
    <div className="hello"><div><b>{m ? `${greeting()}, ${m.firstName}` : 'Welcome to Kessora'}</b><small>{m ? (d.checkedInToday ? `Day ${d.streak} streak · keep glowing` : 'Your glow starts here') : 'Your glow starts here'}</small></div><span className="app-logo">KESSORA</span><Link to="/app/notifications" className="icon-btn" aria-label="Notifications"><Icon name="bell" /></Link></div>
    <div className="app-search"><Link to="/app/shop" className="input" style={{ color: 'var(--taupe-2)', display: 'flex', alignItems: 'center', gap: 8 }}><Icon name="search" className="icon-sm" /> Search Kessora</Link><Link to="/app/rewards" className="pill pill-outline"><Icon name="sun" className="icon-sm copper" /> {m ? `${n(d.balance)} pts` : 'Join'}</Link></div>
    {m && <ActivityCard />}
    {m ? <div className="glow-card" style={{ marginTop: 12 }}>
      <div className="between"><div><span className="lbl">Your Glow Level</span><div className="row" style={{ gap: 8, margin: '4px 0 2px' }}><Icon name={d.tier.icon} className="icon-sm" /><span className="serif" style={{ fontSize: 24, letterSpacing: '.08em', textTransform: 'uppercase' }}>{d.tier.short}</span></div><div className="num tnum" style={{ fontSize: 38 }}>{n(d.balance)}</div><span style={{ fontSize: 12 }}>Glow Points</span></div><div style={{ textAlign: 'center' }}><TierBadge tier={d.tier} size={50} /></div></div>
      {d.nextReward ? <><div className="progress"><span style={{ width: `${Math.min(100, (d.available / d.nextReward.points) * 100)}%` }} /></div><div className="between" style={{ fontSize: 11.5 }}><span>{n(d.nextReward.points - d.available)} points until your next reward</span><Link to={`/app/rewards/${d.nextReward.id}`} style={{ color: '#fff', textDecoration: 'underline' }}>{d.nextReward.name}</Link></div></> : <p style={{ fontSize: 12 }}>Every reward in the catalogue is within reach.</p>}
      <div className="quick-4" style={{ margin: '14px 0 0' }}>{[['/app/daily', 'Earn Points', 'sun'], ['/app/rewards/catalogue', 'Redeem', 'gift'], ['/app/profile/referrals', 'Refer & Glow', 'users'], ['/app/profile', 'Member Perks', 'medal']].map(([to, l, i]) => <Link key={l} to={to} style={{ color: '#fff' }}><span style={{ background: 'rgba(255,255,255,.18)', border: 0, color: '#fff' }}><Icon name={i} className="icon-sm" /></span>{l}</Link>)}</div>
    </div> : <>
      <div className="app-hero"><h1>Visibly radiant.<br />Confidently <em>you.</em></h1><p>Korean-made PDRN skincare, a guided ritual and a club that rewards the journey.</p><div className="row"><Link to="/app/shop" className="btn btn-primary btn-sm">Shop Now <Icon name="arrow" className="icon-sm" /></Link><Link to="/app/join" className="btn btn-ghost btn-sm">Join Glow Club</Link></div><div className="hero-img"><img src={asset('/images/k7/hero.jpg')} alt="The Kessora ritual" /></div></div>
      <div className="values-row">{[['leaf', 'Clean ingredients'], ['shield', 'Barrier tested'], ['face', 'For all skin types'], ['heart', 'Cruelty free']].map(([i, t]) => <div key={t}><Icon name={i} />{t}</div>)}</div>
    </>}
    <TodaySection />
    {!m && <><ScanCard /><PlayStrip /></>}
    <GlowCircle />
    <YourRewards />
    {m && d.nextMilestone && <div className="app-card"><span className="tiny muted">Next milestone</span><div className="row" style={{ marginTop: 8 }}><img src={d.nextMilestone.image} alt="" style={{ width: 84, height: 84, borderRadius: 12, objectFit: 'cover' }} /><div style={{ flex: 1 }}><b className="small">{n(d.nextMilestone.points)} Points</b><div className="serif" style={{ fontSize: 22 }}>{d.nextMilestone.name}</div><p className="tiny muted">{n(d.nextMilestone.points - d.lifetime)} to go. You're on your way!</p><Link to="/app/journey" className="btn btn-sm btn-light" style={{ marginTop: 6 }}>See Journey <Icon name="chevron" className="icon-sm" /></Link></div></div><div style={{ marginTop: 10 }}><Progress value={d.lifetime} max={d.nextMilestone.points} /></div></div>}
    <div className="cat-row">{STEPS.map(s => { const img = { cleanse: 'cleanser', prep: 'essence', treat: 'serum', hydrate: 'cream', sculpt: 'sculpt-serum' }[s.key]; return <Link key={s.key} to={`/app/shop?step=${s.key}`}><span><img src={asset(`/images/k7/${img}.jpg`)} alt="" /></span>{s.label}</Link> })}</div>
    <div className="dn-tabs">{RITUALS.map(r => <Link key={r.key} to={`/app/shop?time=${r.key}`} className={`dn-tab ${r.key}`}><Icon name={r.icon} /><div><b>{r.title}</b><small>{r.ids.length} steps</small></div><Icon name="chevron" className="icon-sm" /></Link>)}</div>
    <div className="sub-head"><h2>{m?.skinProfile ? 'Recommended for you' : 'Best Sellers'}</h2><Link to="/app/shop">View All →</Link></div>
    <div className="h-scroll">{rec.map(p => <ProductCard key={p.id} product={p} compact />)}</div>
    {daysLeft !== null && <div className="reminder" style={{ marginTop: 14 }}><Icon name="bell" /><div style={{ flex: 1 }}><b className="small">{daysLeft > 0 ? `Serum may run low in ${daysLeft} days` : 'Time to reorder your serum'}</b><p className="tiny muted">We'll remind you to reorder. Manage in settings.</p></div><button className="btn btn-sm btn-primary" onClick={() => actions.addToCart('serum')}>Reorder</button></div>}
    <div className="launch"><div className="launch-copy"><small>New launch</small><h2>The Essential 3</h2><p>Mist, brighten and firm in three steps.</p><Link to="/app/product/the-essential-3" className="btn btn-primary btn-sm">Shop Collection <Icon name="arrow" className="icon-sm" /></Link></div><img src={asset('/images/k7/hero.jpg')} alt="" /></div>
    <div className="launch" style={{ background: '#f4f4f2' }}><div className="launch-copy"><small>Complete your ritual</small><h2>Save 15%</h2><p>When you add four steps to your bag.</p><Link to="/app/routine" className="btn btn-primary btn-sm">Build Routine</Link></div><img src={asset('/images/k7/collection.jpg')} alt="" /></div>
  </div>
}
