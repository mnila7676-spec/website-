import React, { useState } from 'react'
import { asset } from '@/lib/asset'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { TierBadge, Progress, Avatar } from '@/components/ui'
import { ActivityCard } from '@/components/Ticker'
import { useStore, leaderboard } from '@/store/store'
import { PrivilegeCard } from '@/components/Club'
import { REWARDS, REWARD_TABS } from '@/data/rewards'
import { MILESTONES , POINT_VALUE_SGD } from '@/data/club'
import { n } from '@/lib/format'
import { SpinCard } from './Spin'
import { RaceCard } from './Race'

export function AppRewards() {
  const { state, d } = useStore(); const lb = leaderboard(state, 'weekly')
  if (!state.member) return <div className="screen"><div className="screen-head"><h1>Glow Club</h1></div><div className="banner copper"><div className="banner-copy"><h2>Join Glow Club</h2><p>Your skincare journey, rewarded.</p><Link to="/app/join" className="btn btn-light btn-sm">Join free</Link></div><img src={asset('/images/k7/collection.jpg')} alt="" /></div><AppCatalogueList tab="everyday" /></div>
  return <div className="screen">
    <div className="screen-head"><h1>Glow Club</h1><Link to="/app/notifications" className="icon-btn"><Icon name="bell" /></Link></div>
    <ActivityCard />
    <div className="glow-card" style={{ marginTop: 12 }}><div className="between"><div><span className="lbl">Your balance</span><div className="num tnum">{n(d.balance)}</div><span style={{ fontSize: 12 }}>Glow Points · worth about S${Math.floor(d.balance * POINT_VALUE_SGD)} in rewards</span></div><div style={{ textAlign: 'center' }}><TierBadge tier={d.tier} size={50} /><div style={{ fontSize: 11, marginTop: 4 }}>{d.tier.name}</div></div></div>
      {d.next && <><div className="progress"><span style={{ width: `${d.next.unit === 'points' ? (d.tierPoints / (d.tierPoints + d.next.need)) * 100 : (d.successfulReferrals / (d.successfulReferrals + d.next.need)) * 100}%` }} /></div><div className="between" style={{ fontSize: 11.5 }}><span>{n(d.next.need)} {d.next.unit === 'points' ? 'tier points' : d.next.unit} to {d.next.tier.short}</span><Icon name="medal" className="icon-sm" /></div></>}</div>
    <div className="app-card"><div className="between"><h3>Milestone Rewards</h3><Link to="/app/journey" className="tiny muted">View All</Link></div>
      <div className="ms-row" style={{ marginTop: 10 }}>{[0, 2, 4].map((idx, i) => { const m = MILESTONES[idx]; return <React.Fragment key={m.points}>{i > 0 && <span className="dash" />}<Link to="/app/journey" className={`node ${d.lifetime >= m.points ? '' : 'locked'}`}><img src={m.image} alt="" /><b>{m.name}</b><small>at {n(m.points)} pts</small></Link></React.Fragment> })}</div></div>
    <div className="club-links"><Link to="/app/wallet"><Icon name="wallet" /><b>Wallet</b><small>Balance and history</small></Link><Link to="/app/membership"><Icon name="crown" /><b>Membership</b><small>Tiers and privilege</small></Link></div>
    <PrivilegeCard />
    <Link to="/app/rewards/rules" className="app-card" style={{ display: 'block' }}><div className="row"><Icon name="info" className="copper" /><div style={{ flex: 1 }}><b className="small">How points work</b><p className="tiny muted">What earns, what it is worth and the limits that keep it fair</p></div><Icon name="chevron" className="icon-sm muted" /></div></Link>
    <Link to="/app/play" className="app-card" style={{ display: 'block' }}><div className="row"><Icon name="compass" className="copper" /><div style={{ flex: 1 }}><b className="small">Daily game</b><p className="tiny muted">Beauty Crush and today's leaderboard</p></div><Icon name="chevron" className="icon-sm muted" /></div></Link>
    <Link to="/app/daily" className="daily-cta"><Icon name="sun" /><b style={{ flex: 1 }}>Daily Glow · {d.checkedInToday ? 'missions' : `Collect ${state.admin.missionPoints.checkin ?? 5} pts`}</b><Icon name="chevron" className="icon-sm" /></Link>
    <Link to="/app/leaderboard" className="app-card" style={{ display: 'block' }}><div className="row"><Icon name="bar-chart" className="copper" /><div style={{ flex: 1 }}><b className="small">Leaderboard</b><p className="tiny muted">You are #{lb.youIdx + 1} this week</p></div><Icon name="chevron" className="icon-sm muted" /></div><div className="row" style={{ marginTop: 10, gap: 4 }}>{lb.rows.slice(0, 3).map(r => <Avatar key={r.name} initials={r.initials} size={28} />)}<span className="tiny muted" style={{ marginLeft: 6 }}>See how you rank</span></div></Link>
    <div className="sub-head"><h2>Use Your Points</h2><Link to="/app/rewards/catalogue">All rewards →</Link></div>
    <AppCatalogueList tab="everyday" limit={3} />
  </div>
}

function AppCatalogueList({ tab, limit }: { tab: string; limit?: number }) {
  const { state, actions, d } = useStore()
  const list = REWARDS.filter(r => r.category === tab).slice(0, limit ?? 99)
  return <div>{list.map(r => { const saved = state.savedRewards.includes(r.id); return <div key={r.id} className="rcard-app"><Link to={`/app/rewards/${r.id}`}><img src={r.image} alt="" /></Link><Link to={`/app/rewards/${r.id}`}><b>{r.name}</b><p>{r.blurb}</p><div className="pts"><Icon name="sun" className="icon-sm" /> {r.points ? `${n(r.points)} pts` : 'Tier benefit'}</div>{r.hero && state.member && <div style={{ marginTop: 6 }}><Progress value={d.available} max={r.points} /><span className="tiny muted tnum">{n(d.available)} / {n(r.points)} pts</span></div>}</Link><button className={`save ${saved ? 'on' : ''}`} onClick={() => actions.saveReward(r.id)} aria-label="Save"><Icon name={saved ? 'heart-fill' : 'heart'} className="icon-sm" /></button></div> })}</div>
}
export function AppCatalogue() {
  const { state, d } = useStore(); const [tab, setTab] = useState('everyday'); const nav = useNavigate()
  return <div className="screen">
    <div className="screen-head"><button className="icon-btn" onClick={() => nav(-1)}><Icon name="chevron-left" /></button><h1 style={{ fontSize: 24 }}>Use Your Points</h1>{state.member ? <span className="pill pill-outline"><Icon name="sun" className="icon-sm copper" /> {n(d.available)} pts</span> : <span />}</div>
    <div className="h-scroll" style={{ marginBottom: 12 }}>{REWARD_TABS.map(t => <button key={t.key} className={`chip ${tab === t.key ? 'active' : ''}`} style={{ flex: 'none' }} onClick={() => setTab(t.key)}>{t.label}</button>)}</div>
    <AppCatalogueList tab={tab} />
  </div>
}
