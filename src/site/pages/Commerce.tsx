import { rewardById } from '@/data/rewards'
import React, { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { QtyStepper, Empty, TierBadge } from '@/components/ui'
import { GIFT_OPTIONS } from '@/components/Prompts'
import { useStore } from '@/store/store'
import { productById, money, POINTS_PER_DOLLAR, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE, PRODUCTS } from '@/data/products'
import { WELCOME_POINTS } from '@/data/club'
import { n, fmtDate } from '@/lib/format'
import { useLinks } from '@/lib/links'
import { POINT_VALUE_SGD } from '@/data/club'

export function CartView() {
  const { state, d, actions } = useStore(); const L = useLinks()
  const items = state.cart.map(c => ({ ...c, p: productById(c.productId)! })).filter(x => x.p)
  const canGift = state.member && !state.member.oneForOneUsed && items.some(i => !i.gift && i.p.giftEligible && !GIFT_OPTIONS.includes(i.p.id)) && !items.some(i => i.gift)
  const pts = Math.round(d.cartSubtotal * d.pointsPerDollar * (state.member ? d.tier.multiplier : 1))
  const ship = d.cartSubtotal >= FREE_SHIPPING_THRESHOLD || d.tier.key === 'luminous' || d.tier.key === 'ambassador' ? 0 : SHIPPING_FEE
  if (!items.length) return <Empty title="Your bag is empty" blurb="Build a ritual and earn Glow Points with every product." action={<Link to={L.shop} className="btn btn-primary">Shop skincare</Link>} />
  return <div className={L.app ? '' : 'cart-layout'}>
    <div>
      {items.map(i => <div key={i.productId + (i.gift ? 'g' : '')} className="cart-item"><img src={i.p.image} alt="" /><div><h3>{i.p.name}{i.gift && <span className="pill pill-success tiny" style={{ marginLeft: 8 }}>Complimentary</span>}</h3><p className="small muted">{i.p.tagline} · {i.p.size}</p>{!i.gift && <div className="row" style={{ marginTop: 8 }}><QtyStepper small value={i.qty} onChange={v => actions.setQty(i.productId, v)} /><button className="link-btn tiny" onClick={() => actions.removeFromCart(i.productId)}>Remove</button></div>}{i.gift && <button className="link-btn tiny" onClick={() => actions.removeFromCart(i.productId)}>Remove gift</button>}</div><b className="tnum">{i.gift ? money(0) : money(i.p.price * i.qty)}</b></div>)}
      {canGift && <div className="reminder" style={{ marginTop: 16 }}><Icon name="gift" /><div><b className="small">Your 1-for-1 is unlocked</b><p className="tiny muted">Choose a complimentary item: {GIFT_OPTIONS.map(id => productById(id)!.name).join(', ')}.</p></div><button className="btn btn-sm btn-primary" onClick={() => actions.addToCart(GIFT_OPTIONS[0], 1, true)}>Add gift</button></div>}
      {!state.member && <div className="member-strip"><Icon name="sparkle" className="copper" /><span>Join Glow Club to earn <b>{n(pts)} points</b> on this order, {WELCOME_POINTS} welcome points and a 1-for-1 gift.</span><Link to={L.join} className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }}>Join</Link></div>}
      {d.cartSubtotal < FREE_SHIPPING_THRESHOLD && d.cartSubtotal > 0 && <p className="tiny muted" style={{ marginTop: 12 }}>Add {money(FREE_SHIPPING_THRESHOLD - d.cartSubtotal)} more for complimentary delivery.</p>}
    </div>
    <aside className="summary" style={L.app ? { position: 'static', marginTop: 16 } : undefined}>
      <h3>Summary</h3>
      <div className="rb-line"><span>Subtotal</span><span className="tnum">{money(d.cartSubtotal)}</span></div>
      <div className="rb-line"><span>Delivery</span><span className="tnum">{ship ? money(ship) : 'Complimentary'}</span></div>
      <div className="rb-line total"><span>Total</span><span className="tnum">{money(d.cartSubtotal + ship)}</span></div>
      {state.member && <p className="pdp-earn" style={{ margin: '6px 0 14px' }}><Icon name="sun" className="icon-sm" /> You will earn +{n(pts)} Glow Points</p>}
      <Link to={L.checkout} className="btn btn-primary btn-block btn-lg">Checkout</Link>
      <Link to={L.shop} className="btn btn-ghost btn-block" style={{ marginTop: 8 }}>Continue shopping</Link>
      {state.member && <div className="member-strip"><TierBadge tier={d.tier} size={34} /><span className="small">{d.tier.name} · {d.tier.multiplier}x points{d.tier.key === 'luminous' || d.tier.key === 'ambassador' ? ' · free delivery' : ''}</span></div>}
    </aside>
  </div>
}
export function Cart() { return <div className="container"><div className="page-hero"><p className="eyebrow">Your bag</p><h1>Bag</h1></div><CartView /><div style={{ height: 60 }} /></div> }

export function CheckoutView() {
  const { state, d, actions } = useStore(); const L = useLinks(); const nav = useNavigate()
  const items = state.cart.map(c => ({ ...c, p: productById(c.productId)! }))
  const vouchers = state.redemptions.filter(r => r.rewardId.startsWith('voucher-') && r.status === 'approved')
  const express = state.redemptions.find(r => r.rewardId === 'express-delivery' && r.status === 'approved')
  const [voucher, setVoucher] = useState<string>(''); const [useExpress, setUseExpress] = useState(false); const [refCode, setRefCode] = useState(''); const friendOk = !!state.member && !state.orders.length && /-GLOW$/i.test(refCode.trim()) && refCode.trim().toUpperCase() !== state.member.referralCode; const [addr, setAddr] = useState(state.member?.addresses[0] ? `${state.member.addresses[0].line1} ${state.member.addresses[0].line2 ?? ''}, ${state.member.addresses[0].postal}` : ''); const [name, setName] = useState(state.member ? `${state.member.firstName} ${state.member.lastName}` : ''); const [email, setEmail] = useState(state.member?.email ?? ''); const [pay, setPay] = useState('card'); const [credit, setCredit] = useState(0)
  const sub = d.cartSubtotal; const vr = rewardById(vouchers.find(x => x.id === voucher)?.rewardId ?? ''); const disc = (vr && sub >= (vr.minSpend ?? 0) ? (vr.voucherValue ?? 0) : 0) + (friendOk ? Math.round(sub * (state.admin.friendDiscount ?? 15) / 100) : 0); const ship = useExpress ? 0 : sub >= FREE_SHIPPING_THRESHOLD || d.tier.key === 'luminous' || d.tier.key === 'ambassador' ? 0 : SHIPPING_FEE
  // wallet credit: points as money off, in steps of 200 points (S$1), capped at a share of the basket
  const capPct = state.admin.creditCapPercent ?? 50; const afterDisc = Math.max(0, sub - disc)
  const maxCredit = state.member ? Math.floor(Math.min(d.available, Math.floor((afterDisc * capPct / 100) / POINT_VALUE_SGD)) / 200) * 200 : 0
  const creditPts = Math.min(credit, maxCredit); const creditVal = Math.round(creditPts * POINT_VALUE_SGD * 100) / 100
  const total = Math.max(0, afterDisc - creditVal + ship)
  const privilegeOpen = !!state.member && state.admin.privilege?.enabled && !d.privilegeMonth
  const pts = state.member ? Math.round((afterDisc - creditVal) * d.pointsPerDollar * d.tier.multiplier) : 0; const firstBonus = state.member && !state.orders.length ? (state.admin.firstPurchaseBonus ?? 1000) : 0
  if (!items.length) return <Empty title="Nothing to check out" action={<Link to={L.shop} className="btn btn-primary">Shop skincare</Link>} />
  const place = () => { if (!name || !email || !addr) return; const v = vouchers.find(x => x.id === voucher); const o = actions.placeOrder({ voucher: v, express: useExpress, address: addr, referralCode: refCode, creditPoints: creditPts }); if (useExpress && express) actions.useRedemption(express.id); nav(`${L.base}/order/${o.id}`) }
  return <div className={L.app ? '' : 'cart-layout'}>
    <div>
      <div className="checkout-steps"><span className="on">1 Details</span><span>›</span><span className="on">2 Delivery</span><span>›</span><span className="on">3 Payment</span></div>
      {!state.member && <div className="member-strip" style={{ marginBottom: 16 }}><Icon name="sparkle" className="copper" /><span>Members earn points on this order. <Link to={L.join} className="copper">Join free</Link> or <Link to={L.signin} className="copper">sign in</Link>.</span></div>}
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}><div className="field"><label className="label">Full name</label><input className="input" value={name} onChange={e => setName(e.target.value)} /></div><div className="field"><label className="label">Email</label><input className="input" value={email} onChange={e => setEmail(e.target.value)} /></div></div>
      <div className="field"><label className="label">Delivery address</label><input className="input" value={addr} onChange={e => setAddr(e.target.value)} placeholder="Street, unit, postal code" /></div>
      <h3 style={{ fontSize: 20, margin: '18px 0 8px' }}>Delivery</h3>
      <label className={`opt ${!useExpress ? 'on' : ''}`}><input type="radio" checked={!useExpress} onChange={() => setUseExpress(false)} /> Standard · 1 to 3 working days · {sub >= FREE_SHIPPING_THRESHOLD || (d.tier.key === 'luminous' || d.tier.key === 'ambassador') ? 'Complimentary' : money(SHIPPING_FEE)}</label>
      <label className={`opt ${useExpress ? 'on' : ''}`} style={{ opacity: express ? 1 : .6 }}><input type="radio" checked={useExpress} disabled={!express} onChange={() => setUseExpress(true)} /> Express same-day · {express ? 'Complimentary (reward in wallet)' : 'Redeem Express Delivery reward for 400 pts'}</label>
      {state.member && <><h3 style={{ fontSize: 20, margin: '18px 0 8px' }}>Rewards</h3>
        <label className={`opt ${!voucher ? 'on' : ''}`}><input type="radio" checked={!voucher} onChange={() => setVoucher('')} /> No voucher</label>
        {vouchers.map(v => <label key={v.id} className={`opt ${voucher === v.id ? 'on' : ''}`}><input type="radio" checked={voucher === v.id} onChange={() => setVoucher(v.id)} /> {rewardById(v.rewardId)?.name} · {v.code} {sub < (rewardById(v.rewardId)?.minSpend ?? 0) && <span className="tiny muted">(min spend S${rewardById(v.rewardId)?.minSpend})</span>}</label>)}
        {!vouchers.length && <p className="tiny muted">No vouchers in your wallet. <Link to={L.reward('voucher-20')} className="copper">Redeem one from 2,000 pts</Link>.</p>}</>}
      {state.member && <div className="credit-box">
        <div className="between"><b>Wallet credit</b><span className="tiny muted">{n(d.available)} pts available · worth {money(d.available * POINT_VALUE_SGD)}</span></div>
        {maxCredit >= 200 ? <>
          <input type="range" min={0} max={maxCredit} step={200} value={creditPts} onChange={e => setCredit(Number(e.target.value))} aria-label="Glow Points to use as credit" />
          <div className="between small"><span>Use <b className="tnum">{n(creditPts)}</b> points</span><b className="copper tnum">−{money(creditVal)}</b></div>
          <div className="row" style={{ gap: 8, marginTop: 8 }}><button type="button" className="chip" onClick={() => setCredit(0)}>None</button><button type="button" className="chip" onClick={() => setCredit(Math.floor(maxCredit / 400) * 200)}>Half</button><button type="button" className="chip" onClick={() => setCredit(maxCredit)}>Maximum</button></div>
          <p className="tiny muted" style={{ marginTop: 8 }}>200 points take S$1 off. Credit covers up to {capPct}% of the items, and points are earned on what you pay.</p>
        </> : <p className="tiny muted" style={{ marginTop: 6 }}>You need at least 200 points to use credit on this order.</p>}
      </div>}
      {privilegeOpen && <div className="rp-strip"><Icon name="crown" className="icon-sm" /><div><b>Ritual &amp; Privilege unlocks with this order</b><span>{state.admin.privilege.title}</span></div></div>}
      {state.member && !state.orders.length && <><h3 style={{ fontSize: 20, margin: '18px 0 8px' }}>Refer & Glow</h3><div className="field"><label className="label">Friend's referral code · {state.admin.friendDiscount ?? 15}% off your first order</label><input className="input" value={refCode} onChange={e => setRefCode(e.target.value.toUpperCase())} placeholder="e.g. AMELIA-GLOW" style={{ maxWidth: 280 }} />{friendOk && <p className="tiny copper" style={{ marginTop: 6 }}>Friend discount applied. Your friend is rewarded once this order qualifies.</p>}</div></>}
      <h3 style={{ fontSize: 20, margin: '18px 0 8px' }}>Payment</h3>
      {[['card', 'Credit or debit card'], ['paynow', 'PayNow'], ['apple', 'Apple Pay / Google Pay']].map(([k, l]) => <label key={k} className={`opt ${pay === k ? 'on' : ''}`}><input type="radio" checked={pay === k} onChange={() => setPay(k)} /> {l}</label>)}
      <div className="pay-box"><Icon name="lock" className="icon-sm" /> Payment is processed by the gateway in the live build. This concept build places a demo order without charging anything. No card details are collected here.</div>
    </div>
    <aside className="summary" style={L.app ? { position: 'static', marginTop: 16 } : undefined}>
      <h3>Order</h3>
      {items.map(i => <div key={i.productId + (i.gift ? 'g' : '')} className="rb-line"><span>{i.p.name}{i.gift ? ' (gift)' : ` × ${i.qty}`}</span><span className="tnum">{i.gift ? money(0) : money(i.p.price * i.qty)}</span></div>)}
      {disc > 0 && <div className="rb-line"><span className="copper">Voucher</span><span className="copper tnum">−{money(disc)}</span></div>}
      {creditVal > 0 && <div className="rb-line"><span className="copper">Wallet credit · {n(creditPts)} pts</span><span className="copper tnum">−{money(creditVal)}</span></div>}
      <div className="rb-line"><span>Delivery</span><span className="tnum">{ship ? money(ship) : 'Complimentary'}</span></div>
      <div className="rb-line total"><span>Total</span><span className="tnum">{money(total)}</span></div>
      {state.member && <p className="pdp-earn" style={{ margin: '6px 0 14px' }}><Icon name="sun" className="icon-sm" /> +{n(pts)} Glow Points on delivery{firstBonus ? ` · +${n(firstBonus)} first purchase bonus` : ''}</p>}
      <button className="btn btn-primary btn-block btn-lg" onClick={place} disabled={!name || !email || !addr}>Place order · {money(total)}</button>
    </aside>
  </div>
}
export function Checkout() { return <div className="container"><div className="page-hero"><p className="eyebrow">Checkout</p><h1>Almost there</h1></div><CheckoutView /><div style={{ height: 60 }} /></div> }

export function OrderConfirmView() {
  const { id } = useParams(); const { state, d } = useStore(); const L = useLinks(); const o = state.orders.find(x => x.id === id)
  if (!o) return <Empty title="Order not found" action={<Link to={L.shop} className="btn btn-primary">Shop</Link>} />
  return <div className="reveal" style={{ padding: L.app ? '24px 0' : '48px 0' }}>
    <span className="reveal-check"><Icon name="check" /></span>
    <h2>Thank you{state.member ? `, ${state.member.firstName}` : ''}</h2>
    <p className="muted">Order <b className="tnum">{o.id}</b> is being prepared. A confirmation is on its way to your inbox.</p>
    <div className="reveal-card" style={{ maxWidth: 440 }}><div style={{ textAlign: 'left' }}>{o.items.map(i => <p key={i.productId + (i.gift ? 'g' : '')} className="small">{productById(i.productId)?.name}{i.gift ? ' · complimentary' : ` × ${i.qty}`}</p>)}<p className="small" style={{ marginTop: 6 }}><b>Total {money(o.total)}</b> · {o.express ? 'Express same-day' : 'Standard delivery'}</p></div>{state.member && <div style={{ textAlign: 'center' }}><span className="tiny muted">Earned</span><div className="serif copper tnum" style={{ fontSize: 28 }}>+{n(o.pointsEarned)}</div><span className="tiny muted">pts</span></div>}</div>
    {(state.privileges ?? []).filter(x => x.orderId === o.id).map(x => <div key={x.code} className="rp-strip" style={{ maxWidth: 440, margin: '14px auto 0', textAlign: 'left' }}><Icon name="crown" className="icon-sm" /><div><b>Ritual &amp; Privilege unlocked</b><span>{x.title} · code {x.code}</span></div></div>)}
    {!!o.creditValue && <p className="small muted" style={{ marginTop: 10 }}>{n(o.creditPoints ?? 0)} points used as {money(o.creditValue)} wallet credit.</p>}
    {state.member && d.nextMilestone && <p className="small muted" style={{ marginTop: 14 }}>{n(d.nextMilestone.points - d.lifetime)} points to {d.nextMilestone.name}. Review this purchase once it arrives for +{n(state.admin.missionPoints?.review ?? 150)} points.</p>}
    <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}><Link to={state.member ? (L.app ? '/app/profile/orders' : '/account/orders') : L.shop} className="btn btn-primary">{state.member ? 'Track order' : 'Continue shopping'}</Link><Link to={L.ritual} className="btn btn-light">Set up my routine</Link></div>
  </div>
}
export function OrderConfirm() { return <div className="container"><OrderConfirmView /></div> }
