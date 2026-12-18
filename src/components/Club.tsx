import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icon'
import { useStore, tiersView } from '@/store/store'
import { POINT_VALUE_SGD } from '@/data/club'
import { POWERUPS } from '@/data/games'
import { money } from '@/data/products'
import { n, fmtDate } from '@/lib/format'
import { useLinks } from '@/lib/links'

const SOURCE: Record<string, [string, string]> = {
  order: ['Purchase', 'bag'], credit: ['Shop credit', 'bag'], powerup: ['Game power-up', 'sparkle'], reward: ['Reward', 'gift'], 'reward-hold': ['Reward on hold', 'gift'],
  referral: ['Referral', 'users'], 'referral-bonus': ['Referral bonus', 'users'], welcome: ['Sign-up', 'sparkle'], bonus: ['Bonus', 'sparkle'], spin: ['Glow Spin', 'compass'],
  game: ['Beauty Crush', 'sparkle'], checkin: ['Check-in', 'sun'], review: ['Review', 'star'], profile: ['Skin profile', 'user'], visit: ['Store visit', 'home'], adjust: ['Adjustment', 'settings'], scan: ['Skin Scan', 'sun'],
}
const label = (s: string) => SOURCE[s] ?? SOURCE[s.split('-')[0]] ?? [s[0]?.toUpperCase() + s.slice(1), 'sun']

/* The wallet: one balance, what it is worth, the two things it buys, and every movement. */
export function WalletPanel() {
  const { state, d } = useStore(); const L = useLinks(); const [f, setF] = useState<'all' | 'in' | 'out' | 'pending'>('all'); const [shown, setShown] = useState(20)
  const all = [...state.ledger].reverse()
  const list = all.filter(e => f === 'all' || (f === 'pending' ? e.type === 'pending' : e.type !== 'pending' && (f === 'in' ? e.points > 0 : e.points < 0)))
  const spentOn = (src: string) => Math.abs(state.ledger.filter(e => e.source === src && e.points < 0).reduce((t, e) => t + e.points, 0))
  return <div className="wallet">
    <div className="wallet-card">
      <div className="wallet-top"><span>Kessora Wallet</span><span>{state.member?.memberId}</span></div>
      <p className="wallet-lbl">Available balance</p>
      <div className="wallet-bal"><b className="tnum">{n(d.available)}</b><span>Glow Points</span></div>
      <p className="wallet-worth">Worth <b>{money(d.available * POINT_VALUE_SGD)}</b> as shop credit · 200 points = S$1</p>
      <div className="wallet-meta"><div><small>Earned</small><b className="tnum">{n(d.earned)}</b></div><div><small>Used</small><b className="tnum">{n(d.redeemed)}</b></div><div><small>On hold</small><b className="tnum">{n(d.held)}</b></div><div><small>Expiring in 90 days</small><b className="tnum">{n(d.expiring)}</b></div></div>
    </div>
    <div className="wallet-uses">
      <Link to={L.shop} className="wallet-use"><span className="wu-ic"><Icon name="bag" /></span><div><b>Shop credit</b><p>Use points as money off at checkout, up to {state.admin.creditCapPercent ?? 50}% of your items.</p><small>{n(spentOn('credit'))} pts used so far</small></div><Icon name="chevron" className="icon-sm" /></Link>
      <Link to="/app/play/crush" className="wallet-use"><span className="wu-ic"><Icon name="sparkle" /></span><div><b>Game power-ups</b><p>{POWERUPS.moves.name} for {POWERUPS.moves.cost} pts, {POWERUPS.burst.name} for {POWERUPS.burst.cost} pts in Beauty Crush.</p><small>{n(spentOn('powerup'))} pts used so far</small></div><Icon name="chevron" className="icon-sm" /></Link>
      <Link to={L.rewards} className="wallet-use"><span className="wu-ic"><Icon name="gift" /></span><div><b>Rewards</b><p>Vouchers, minis, full sizes and experiences from the catalogue.</p><small>{n(spentOn('reward'))} pts used so far</small></div><Icon name="chevron" className="icon-sm" /></Link>
    </div>
    <div className="wallet-hist">
      <div className="between" style={{ flexWrap: 'wrap', gap: 10 }}><h3>Transactions</h3><div className="tabs">{([['all', 'All'], ['in', 'Points in'], ['out', 'Points out'], ['pending', 'On hold']] as const).map(([k, l]) => <button key={k} className={f === k ? 'active' : ''} onClick={() => { setF(k); setShown(20) }}>{l}</button>)}</div></div>
      <ul className="wtx">{list.slice(0, shown).map(e => { const [lb, ic] = label(e.source); return <li key={e.id}><span className={`wtx-ic ${e.points < 0 ? 'out' : ''}`}><Icon name={ic} className="icon-sm" /></span><div><b>{e.note}</b><small>{lb} · {fmtDate(e.ts)}{e.type === 'pending' ? ' · on hold' : ''}</small></div><span className={`wtx-amt tnum ${e.type === 'pending' ? 'pend' : e.points > 0 ? 'pos' : 'neg'}`}>{e.points > 0 ? '+' : ''}{n(e.points)}</span></li> })}</ul>
      {!list.length && <p className="small muted" style={{ padding: '16px 0' }}>Nothing here yet.</p>}
      {list.length > shown && <button className="btn btn-light btn-sm" onClick={() => setShown(s => s + 20)}>Show more</button>}
    </div>
  </div>
}

/* Tier progress bar with every tier marked along it. */
export function TierProgress({ dark }: { dark?: boolean }) {
  const { state, d } = useStore(); const tiers = tiersView(state).filter(t => t.key !== 'ambassador'); const th = state.admin.thresholds
  const marks = [0, th.radiant, th.luminous]; const top = th.luminous * 1.15
  const pct = Math.min(100, (d.tierPoints / top) * 100)
  return <div className={`tierbar ${dark ? 'dark' : ''}`}>
    <div className="tierbar-head"><div><small>Your tier</small><b>{state.member ? d.tier.name : 'Not a member yet'}</b></div><div style={{ textAlign: 'right' }}><small>Tier points</small><b className="tnum">{n(state.member ? d.tierPoints : 0)}</b></div></div>
    <div className="tierbar-track"><span style={{ width: `${state.member ? pct : 0}%` }} />{marks.map((m, i) => <i key={i} className={state.member && d.tierPoints >= m ? 'on' : ''} style={{ left: `${(m / top) * 100}%` }} />)}</div>
    <div className="tierbar-labels">{tiers.map((t, i) => <span key={t.key} style={{ left: `${(marks[i] / top) * 100}%` }}><b>{t.name}</b><small>{marks[i] ? `${n(marks[i])} pts` : 'Join'}</small></span>)}</div>
    <p className="tierbar-note">{!state.member ? 'Join free to start at the first tier.' : d.next ? d.next.unit === 'points' ? `${n(d.next.need)} more tier points to reach ${d.next.tier.name}. Tier points come from purchases and referrals.` : `You are at the top spending tier. ${d.next.need} more successful referral${d.next.need === 1 ? '' : 's'} for ${d.next.tier.name}.` : 'You hold the highest tier.'}</p>
  </div>
}

/* Ritual & Privilege: once a month, any purchase unlocks the offer the admin has set. */
export function PrivilegeCard() {
  const { state, d } = useStore(); const L = useLinks(); const p = state.admin.privilege
  if (!p?.enabled) return null
  const got = d.privilegeMonth; const month = new Date().toLocaleDateString('en-SG', { month: 'long' })
  const resets = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toLocaleDateString('en-SG', { day: 'numeric', month: 'long' })
  return <div className={`rp ${got ? 'got' : ''}`}>
    <div className="rp-mark"><Icon name="crown" /></div>
    <div className="rp-body">
      <p className="eyebrow">Ritual &amp; Privilege · {month}</p>
      <h3>{got?.title ?? p.title}</h3>
      {!got && <p>{p.body}</p>}
      {got ? <div className="rp-state"><Icon name="check-circle" className="icon-sm" /> Unlocked with order {got.orderId} · code <b className="tnum">{got.code}</b>. Next privilege opens on {resets}.</div>
        : <div className="rp-state open"><Icon name="lock" className="icon-sm" /> {state.member ? 'Buy any item this month to unlock it.' : 'Members unlock this with any purchase, once a month.'}</div>}
      <p className="rp-terms">{p.terms}</p>
    </div>
    {!got && <Link to={state.member ? L.shop : L.join} className="btn btn-primary">{state.member ? 'Shop to unlock' : 'Join free'}</Link>}
  </div>
}

/* Membership tiers. Names and benefits are placeholders until the final content is entered in admin. */
export function MembershipPanel() {
  const { state, d } = useStore(); const tiers = tiersView(state); const th = state.admin.thresholds; const pending = state.admin.tiersPending
  const mins: Record<string, string> = { glow: 'Free to join', radiant: `${n(th.radiant)} tier points`, luminous: `${n(th.luminous)} tier points`, ambassador: `${th.ambassador} successful referrals` }
  return <div className="mship">
    {pending && <div className="ph-banner"><b>Placeholder content</b><span>Tier names and benefits below are temporary until the final ones are confirmed.</span></div>}
    <TierProgress />
    <div className="tiers4">{tiers.map(t => { const on = !!state.member && d.tier.key === t.key; return <div key={t.key} className={`tcard ${on ? 'on' : ''}`}>
      {pending && <span className="ph-tag">Placeholder</span>}
      <span className="tcard-ic" style={{ color: t.color }}><Icon name={t.icon} /></span>
      <h3>{t.name}</h3>
      <p className="tcard-min">{mins[t.key]}</p>
      <p className="tcard-x">{t.multiplier}x points on purchases</p>
      <ul>{t.benefits.map(b => <li key={b}><Icon name="check" className="icon-sm" />{b}</li>)}</ul>
      {on && <span className="tcard-you">Your tier</span>}
    </div> })}</div>
    <PrivilegeCard />
    <div className="mship-notes"><div><b>How tiers are earned</b><p>Tier points come from purchases and successful referrals. Games, spins and check-ins earn Glow Points to spend, but do not move your tier.</p></div><div><b>How long a tier lasts</b><p>A tier is kept for 12 months from the day you reach it, then reviewed on the last 12 months of tier points.</p></div></div>
  </div>
}
