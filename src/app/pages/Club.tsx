import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { WalletPanel, MembershipPanel } from '@/components/Club'
import { Podium } from '@/components/Podium'
import { Avatar } from '@/components/ui'
import { useStore, leaderboard } from '@/store/store'
import { n } from '@/lib/format'

const Head = ({ title }: { title: string }) => { const nav = useNavigate(); return <div className="screen-head"><button className="icon-btn" aria-label="Back" onClick={() => nav(-1)}><Icon name="chevron-left" /></button><h1>{title}</h1><span style={{ width: 40 }} /></div> }

export function AppWallet() {
  const { state } = useStore()
  if (!state.member) return <div className="screen"><Head title="Wallet" /><div className="app-card"><b>Your wallet opens when you join</b><p className="small muted" style={{ margin: '6px 0 12px' }}>Glow Points you earn are kept here, to spend on shop credit, rewards and game power-ups.</p><Link to="/app/join" className="btn btn-primary btn-block">Join free</Link></div></div>
  return <div className="screen"><Head title="Wallet" /><WalletPanel /></div>
}

export function AppMembership() { return <div className="screen"><Head title="Membership" /><MembershipPanel /></div> }

/* Club ranking in the app: podium for the top three, a clean list from rank 4. */
export function AppLeaderboard() {
  const { state } = useStore(); const [period, setPeriod] = React.useState<'weekly' | 'monthly' | 'allTime'>('weekly')
  const lb = leaderboard(state, period); const you = lb.youIdx >= 0 ? lb.rows[lb.youIdx] : null
  return <div className="screen"><Head title="Leaderboard" />
    <div className="tabs" style={{ marginBottom: 6 }}>{(['weekly', 'monthly', 'allTime'] as const).map(p => <button key={p} className={period === p ? 'active' : ''} onClick={() => setPeriod(p)}>{p === 'allTime' ? 'All time' : p[0].toUpperCase() + p.slice(1)}</button>)}</div>
    <div className="app-card board-card">
      <Podium key={period} rows={lb.rows.slice(0, 3).map(r => ({ name: r.name, initials: r.initials, value: r.points, you: r.you }))} />
      {you && <div className="board-you"><span>Your rank</span><b>#{lb.youIdx + 1}</b><span className="tnum">{n(you.points)} pts</span></div>}
      <ul className="lb-list clean">{lb.rows.slice(3, 15).map((r, i) => <li key={r.name + i} className={r.you ? 'you' : ''}><span className="rank">{i + 4}</span><Avatar initials={r.initials} variant={r.you ? 'burgundy' : ''} /><span>{r.you ? 'You' : r.name}</span><span className="tnum">{n(r.points)} pts</span></li>)}</ul>
      {you && lb.gapToTop10 > 0 && <div className="lb-gap"><Icon name="bar-chart" className="icon-sm copper" /> <b>{n(lb.gapToTop10)} pts</b> to the top 10</div>}
    </div>
    <p className="tiny muted" style={{ marginTop: 10 }}>Top 3 each week receive a 250-point bonus. Ranked by eligible points; purchase points count up to 1,000 a week so consistency wins.</p>
  </div>
}
