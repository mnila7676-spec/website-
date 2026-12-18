import React, { useEffect, useState } from 'react'
import { asset } from '@/lib/asset'
import { useScrollReveal } from '@/components/Reveal'
import { Preloader } from '@/components/Preloader'
import { Outlet, Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { PointsPill } from '@/components/ui'
import { Ticker } from '@/components/Ticker'
import { MembershipPrompts, GiftDrawer, RewardReveal } from '@/components/Prompts'
import { useStore } from '@/store/store'
import { PRODUCTS, money } from '@/data/products'

const LINKS = [['/shop', 'Shop'], ['/shop?time=day', 'Day cycle'], ['/shop?time=night', 'Night cycle'], ['/skin-solutions', 'Skin diagnostic'], ['/ritual', 'Routine builder'], ['/glow-club', 'Glow Club'], ['/rewards', 'Rewards'], ['/our-story', 'Our story']]

export function SiteLayout() {
  useScrollReveal()
  const { d, state, actions } = useStore(); const nav = useNavigate()
  // a visitor arriving through a creator link (?ref=CODE) is remembered for 30 days
  const [params] = useSearchParams(); const ref = params.get('ref')
  useEffect(() => { if (ref) actions.affiliateVisit(ref) }, [ref]) // eslint-disable-line react-hooks/exhaustive-deps
  const [search, setSearch] = useState(false); const [q, setQ] = useState(''); const [menu, setMenu] = useState(false)
  const results = q.trim().length > 1 ? PRODUCTS.filter(p => (p.name + p.tagline + p.category).toLowerCase().includes(q.toLowerCase())) : []
  return (
    <div className="site">
      <header className="site-header">
        <Ticker />
        <nav className="nav">
          <div className="container nav-inner">
            <div className="nav-left"><button className="icon-btn" aria-label="Menu" onClick={() => setMenu(true)}><Icon name="menu" /></button><span className="menu-label desktop-only">Menu</span><button className="icon-btn" aria-label="Search" onClick={() => setSearch(s => !s)}><Icon name="search" /></button></div>
            <Link to="/" className="logo" aria-label="Kessora home"><img src={asset('/images/kessora/wordmark.png')} alt="Kessora" className="wm" /></Link>
            <div className="nav-actions">
              <Link to="/app" className="icon-btn" aria-label="Member app" title="Member app"><Icon name="phone" /></Link>
              <Link to={state.member ? '/account' : '/sign-in'} className="icon-btn" aria-label="Account"><Icon name="user" /></Link>
              <Link to="/cart" className="icon-btn" aria-label="Bag"><Icon name="bag" />{d.cartCount > 0 && <span className="count">{d.cartCount}</span>}</Link>
            </div>
          </div>
          {search && <div className="nav-search"><div className="container">
            <input autoFocus className="input" placeholder="Search products, concerns, ingredients" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { nav('/shop?q=' + encodeURIComponent(q)); setSearch(false) } if (e.key === 'Escape') setSearch(false) }} />
            {results.length > 0 && <div className="search-results">{results.slice(0, 5).map(p => <Link key={p.id} to={`/product/${p.slug}`} onClick={() => setSearch(false)}><img src={p.image} alt="" /><div><b className="small">{p.name}</b><p className="tiny muted">{p.tagline} · {money(p.price)}</p></div></Link>)}</div>}
          </div></div>}
        </nav>
      </header>
      {menu && <><div className="overlay" onClick={() => setMenu(false)} /><div className="mobile-menu">
        <div className="between"><span className="menu-label" style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, letterSpacing: '.06em', textTransform: 'uppercase' }}>Menu</span><button className="icon-btn" onClick={() => setMenu(false)} aria-label="Close"><Icon name="x" /></button></div>
        {LINKS.map(([to, l]) => <Link key={to} to={to} onClick={() => setMenu(false)}>{l}</Link>)}
        <Link to="/rewards" className="menu-sub" onClick={() => setMenu(false)}>Rewards</Link>
        <Link to="/membership" className="menu-sub" onClick={() => setMenu(false)}>Membership</Link>
        <Link to="/creators" className="menu-sub" onClick={() => setMenu(false)}>Creator Collective</Link>
        <Link to="/learn" className="menu-sub" onClick={() => setMenu(false)}>Learn</Link>
        <Link to="/help" className="menu-sub" onClick={() => setMenu(false)}>Help</Link>
        <Link to={state.member ? '/account' : '/sign-in'} className="menu-sub" onClick={() => setMenu(false)}>{state.member ? 'My account' : 'Sign in'}</Link>
        <Link to="/app" className="menu-sub" onClick={() => setMenu(false)}>Member app</Link>
        <div style={{ marginTop: 16 }}><PointsPill dark /></div>
      </div></>}
      <Preloader />
      <main className="site-main"><Outlet /></main>
      <Footer />
      <MembershipPrompts /><GiftDrawer /><RewardReveal />
    </div>
  )
}

function Footer() {
  const { toast } = useStore(); const [email, setEmail] = useState('')
  return <>
    <section className="newsletter"><div className="container newsletter-inner">
      <div className="row" style={{ gap: 20 }}><img src={asset('/images/k7/sculpt-serum.jpg')} alt="" style={{ width: 90, height: 90, borderRadius: 14, objectFit: 'cover' }} /><div><h3>Your cycle starts in your inbox</h3><p className="muted small">Get ritual tips, new launches and exclusive rewards.</p></div></div>
      <form onSubmit={e => { e.preventDefault(); if (email) { toast('Welcome to the list', { icon: 'mail' }); setEmail('') } }}><input className="input" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} type="email" /><button className="btn btn-primary">Subscribe</button></form>
    </div></section>
    <footer className="footer"><div className="container">
      <div className="footer-grid">
        <div><img src={asset('/images/kessora/wordmark.png')} alt="Kessora" style={{ height: 20, filter: 'grayscale(1) brightness(.2)' }} /><p className="small" style={{ marginTop: 12, maxWidth: 240 }}>A complete skin cycle system: clinic, home care and long-term skin support. Singapore.</p><div className="social"><span>IG</span><span>FB</span><span>TT</span><span>YT</span></div></div>
        <div><h4>Shop</h4><Link to="/shop">All Products</Link><Link to="/shop?sort=best">Best Sellers</Link><Link to="/shop?cat=sets">Sets &amp; Gifts</Link><Link to="/shop?cat=minis">Minis</Link></div>
        <div><h4>Skin Solutions</h4><Link to="/skin-solutions">Find your routine</Link><Link to="/learn">Learn</Link><Link to="/skin-solutions#ingredients">Ingredients</Link></div>
        <div><h4>The Cycle</h4><Link to="/ritual">Build Your Routine</Link><Link to="/product/the-complete-ritual">The Complete Ritual</Link><Link to="/learn">Ritual Guide</Link></div>
        <div><h4>Glow Club</h4><Link to="/glow-club">How it works</Link><Link to="/glow-club#refer">Refer & Glow</Link><Link to="/rewards">Rewards</Link><Link to="/membership">Membership</Link><Link to="/leaderboard">Leaderboard</Link><Link to="/creators">Creator Collective</Link><Link to="/app">Member app</Link></div>
        <div><h4>Help</h4><Link to="/help">FAQ</Link><Link to="/help#shipping">Shipping</Link><Link to="/help#privacy">Privacy (PDPA)</Link><Link to="/help#terms">Terms</Link><Link to="/admin">Admin portal</Link></div>
      </div>
      <div className="footer-bottom"><span>© 2026 Kessora Pte. Ltd. All rights reserved.</span><span>Change delivery country: SINGAPORE (S$)</span><span>Follow us on Instagram and TikTok</span></div>
    </div></footer>
  </>
}
