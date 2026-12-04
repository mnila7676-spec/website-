import React, { useEffect, useState } from 'react'
import { asset } from '@/lib/asset'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '@/store/store'
import { Icon } from './Icon'
import { Modal, Drawer, TierBadge } from './ui'
import { PRODUCTS, productById, money } from '@/data/products'
import { WELCOME_POINTS } from '@/data/club'
import { useLinks } from '@/lib/links'
import { n } from '@/lib/format'

const SS = { modal: 'kessora-modal-shown', bar: 'kessora-bar-dismissed' }
const ss = { get: (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } }, set: (k: string, v: string) => { try { sessionStorage.setItem(k, v) } catch {} } }

/* 1. Scroll modal at ~30% + 2. Floating reminder */
export function MembershipPrompts() {
  const { state } = useStore(); const nav = useNavigate(); const L = useLinks()
  const [modal, setModal] = useState(false); const [bar, setBar] = useState(false)
  const [email, setEmail] = useState(''); const [mobile, setMobile] = useState('')
  const eligible = !state.member && state.admin.scrollModalEnabled
  useEffect(() => {
    if (!eligible) return
    if (ss.get(SS.modal)) { if (!ss.get(SS.bar)) setBar(true); return }
    let fired = false
    const fire = () => { if (fired) return; fired = true; setModal(true); ss.set(SS.modal, '1'); window.removeEventListener('scroll', onScroll); clearTimeout(timer) }
    const onScroll = () => { const h = document.documentElement; const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100; if (pct >= state.admin.modalScrollPercent) fire() }
    // Whichever comes first: ~30% scroll, or the member has been browsing for the configured dwell time (default 30s)
    const timer = setTimeout(fire, Math.max(5, state.admin.modalDelaySeconds ?? 30) * 1000)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer) }
  }, [eligible, state.admin.modalScrollPercent, state.admin.modalDelaySeconds])
  if (!eligible) return null
  const go = () => { setModal(false); setBar(false); nav(`${L.join}?email=${encodeURIComponent(email)}&mobile=${encodeURIComponent(mobile)}`) }
  const later = () => { setModal(false); if (!ss.get(SS.bar)) setBar(true) }
  return <>
    {modal && <Modal onClose={later} className="ab-modal">
      <div className="ab-grid">
        <div className="ab-img"><img src={asset('/images/k7/popup.jpg')} alt="Kessora PDRN Bounce & Firm Cream and VC Glow Boost Serum" /></div>
        <div className="ab-copy">
          <h2>Welcome to<br />Glow Club</h2>
          <p className="ab-lead">Join free for 500 welcome Glow Points and 1-for-1 on your first eligible order.</p>
          <p className="ab-fine">By submitting your email address, you agree to receive marketing emails from Kessora in accordance with our <Link to="/help" onClick={later}>Terms</Link> &amp; <Link to="/help" onClick={later}>Privacy Policy</Link>. You can unsubscribe at any time.</p>
          <form className="ab-field" onSubmit={e => { e.preventDefault(); go() }}><input placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} type="email" aria-label="Email address" /><button type="submit">Continue</button></form>
          <button className="ab-no" onClick={later}>No thank you</button>
        </div>
      </div>
    </Modal>}
    {bar && !modal && <div className="promo-bar">
      <span className="promo-tag">1-for-1</span>
      <div className="promo-bar-copy"><b>Your first Glow Club reward is waiting</b><span className="tiny">Join free and choose a complimentary eligible item at checkout.</span></div>
      <input className="input" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <button className="btn btn-primary btn-sm" onClick={go}>Join &amp; Unlock</button>
      <button className="promo-bar-x" aria-label="Dismiss" onClick={() => { setBar(false); ss.set(SS.bar, '1') }}><Icon name="x" className="icon-sm" /></button>
    </div>}
  </>
}

/* 3. Gift drawer: after an eligible product enters the bag */
export const GIFT_OPTIONS = ['mini-cleanser', 'mini-serum', 'mini-cream']
export function GiftDrawer() {
  const { state, actions } = useStore(); const L = useLinks()
  const [open, setOpen] = useState<string | null>(null); const [choice, setChoice] = useState(GIFT_OPTIONS[0])
  const hasGift = state.cart.some(c => c.gift)
  const eligibleInCart = state.cart.find(c => !c.gift && productById(c.productId)?.giftEligible && !GIFT_OPTIONS.includes(c.productId))
  const canUnlock = !!state.member && !state.member.oneForOneUsed
  useEffect(() => {
    if (!state.admin.giftDrawerEnabled || hasGift || !eligibleInCart) return
    if (state.member && state.member.oneForOneUsed) return
    if (state.prompts.giftDrawerSeenFor.includes(eligibleInCart.productId)) return
    setOpen(eligibleInCart.productId); actions.prompt({ giftDrawerSeenFor: [...state.prompts.giftDrawerSeenFor, eligibleInCart.productId] })
  }, [state.cart.length])
  if (!open) return null
  const paid = productById(open)!
  const add = () => { actions.addToCart(choice, 1, true); setOpen(null) }
  return (
    <Drawer onClose={() => setOpen(null)} title="Your complimentary item" sub={canUnlock ? 'Welcome to Glow Club' : 'New-member 1-for-1'}
      footer={canUnlock ? <div className="stack"><button className="btn btn-primary btn-block" onClick={add}>Add Complimentary Item</button><button className="btn btn-light btn-block" onClick={() => setOpen(null)}>Continue without gift</button><p className="tiny muted text-center">Paid item: {paid.name} · Complimentary item: {money(0)}</p></div>
        : <div className="stack"><Link to={L.join} className="btn btn-primary btn-block" onClick={() => setOpen(null)}>Join Glow Club to unlock</Link><button className="btn btn-light btn-block" onClick={() => setOpen(null)}>Continue without gift</button><p className="tiny muted text-center">Free to join · {WELCOME_POINTS} welcome points · one complimentary item on your first eligible order.</p></div>}>
      <p className="small muted" style={{ marginBottom: 14 }}>{canUnlock ? 'Choose one eligible item below. It ships with your order at no charge.' : `${paid.name} is 1-for-1 eligible. Join Glow Club and choose one of these on us.`}</p>
      <ul className="gift-list">{GIFT_OPTIONS.map(id => { const p = productById(id)!; return <li key={id}><label className={`gift-opt ${choice === id ? 'on' : ''}`}><input type="radio" name="gift" checked={choice === id} onChange={() => setChoice(id)} /><img src={p.image} alt="" /><div><b>{p.name}</b><p className="tiny muted">{p.tagline}</p></div><span className="pill pill-success tiny">Free</span></label></li> })}</ul>
    </Drawer>
  )
}

/* 4. Reward reveal after registration */
export function RewardReveal() {
  const { state, actions, d } = useStore(); const L = useLinks()
  if (!state.member || !state.prompts.rewardReveal) return null
  const close = () => actions.prompt({ rewardReveal: false })
  return (
    <Modal onClose={close} width={520} className="reveal-modal">
      <div className="reveal">
        <span className="reveal-check"><Icon name="check" /></span>
        <h2>Your 1-for-1 is unlocked</h2>
        <p className="muted">Add one eligible product to your bag. You will choose your complimentary item before checkout.</p>
        <div className="reveal-card"><div><b>Glow Club</b><p className="small muted">{d.tier.name} member</p><p className="small copper">{n(WELCOME_POINTS)} welcome points</p></div><TierBadge tier={d.tier} size={54} /></div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}><Link to={L.shop} className="btn btn-primary" onClick={close}>Start Shopping</Link><Link to={L.rewards} className="btn btn-light" onClick={close}>View My Rewards</Link></div>
      </div>
    </Modal>
  )
}
