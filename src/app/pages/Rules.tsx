import React from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import { RULEBOOK, DAILY_ENGAGEMENT_CAP, MONTHLY_ENGAGEMENT_CAP, POINT_VALUE_SGD, STREAK_BONUS, TIERS, WEEKLY_CHALLENGES } from '@/data/club'
import { GAMES } from '@/data/games'
import { n } from '@/lib/format'

/** Plain-language guide to the programme: what earns, what it is worth, and the limits that keep it fair. */
export function AppRules() {
  const nav = useNavigate(); const { state, d } = useStore()
  const mp = (id: string) => state.admin.missionPoints[id] ?? 0
  const ppd = d.pointsPerDollar; const pct = (ppd * POINT_VALUE_SGD * 100)
  const earn: [string, string, string][] = [
    ['Every S$1 you spend', `${ppd} pts`, `About ${pct.toFixed(0)}% back. ${TIERS[1].name} earns ${TIERS[1].multiplier}x, ${TIERS[2].name} ${TIERS[2].multiplier}x.`],
    ['Joining Glow Club', `${n(state.admin.welcomePoints ?? 500)} pts`, 'Once, when you join.'],
    ['Your first order', `${n(state.admin.firstPurchaseBonus ?? 500)} pts`, 'Once, on top of purchase points.'],
    ['Referring a friend', `${n(state.admin.referralReward ?? 2000)} pts`, `After their first order clears its ${state.admin.qualificationDays ?? 14}-day return window.`],
    ['Verified review', `${mp('review')} pts`, 'One per product per order.'],
    ['Skin profile', `${mp('skin-profile')} pts`, 'Once.'],
    ['Daily check-in', `${mp('checkin')} pts`, `Plus up to ${STREAK_BONUS[7]} for a seven-day streak.`],
    ['Morning or evening routine', `${mp('am')} pts each`, 'Once each per day.'],
    ['Learn & Earn lesson', `${mp('learn')} pts`, 'One a day.'],
    ['Weekly Skin Scan', '10 pts', 'Once a week.'],
    ['Daily game', `${GAMES.crush.playPts} + ${GAMES.crush.targetPts} pts`, 'Beauty Crush, per day: first finished board, then the target.'],
    ['Daily Glow Spin', '2 to 15 pts', 'One free spin a day.'],
    ['Weekly and monthly challenges', `${Math.min(...WEEKLY_CHALLENGES.map(c => c.bonus))} to ${Math.max(...WEEKLY_CHALLENGES.map(c => c.bonus))} pts`, 'When every task is done.'],
  ]
  return <div className="screen rules">
    <div className="screen-head"><button className="icon-btn" onClick={() => nav(-1)} aria-label="Back"><Icon name="chevron-left" /></button><h1>How points work</h1><span style={{ width: 38 }} /></div>
    <div className="rule-hero"><small>What a point is worth</small><b>1,000 points = S${(1000 * POINT_VALUE_SGD).toFixed(0)}</b><span>of reward value. Spend earns the most. Play and habits add a little every day.</span></div>
    <div className="sub-head"><h2>Ways to earn</h2></div>
    <div className="app-card rule-table">{earn.map(([a, b, c]) => <div key={a} className="rule-row"><div><b>{a}</b><small>{c}</small></div><span>{b}</span></div>)}</div>
    <div className="sub-head"><h2>Limits that keep it fair</h2></div>
    <div className="app-card"><ul className="rule-list">
      <li><b>Daily and monthly caps.</b> Check-ins, routines, lessons, spins, races and games together pay at most {DAILY_ENGAGEMENT_CAP} points a day and {n(MONTHLY_ENGAGEMENT_CAP)} a month. You have earned {d.engagementToday} today and {n(d.engagementMonth)} this month.</li>
      <li><b>Tiers follow purchases.</b> Only purchase and referral points count toward Radiant and Luminous. You have {n(d.tierPoints)} tier points.</li>
      <li><b>The game pays once a day.</b> Replay as often as you like. Your best score counts, the points do not repeat.</li>
      <li><b>Referrals must be real.</b> The reward arrives after a friend's first order of S$80 or more is past its return window. Up to {state.admin.referralLimit ?? 5} rewarded referrals a month. Self-referrals are blocked.</li>
      <li><b>Every reward has a limit.</b> Each reward page shows how often it can be redeemed. Experiences are confirmed by our team before points are deducted.</li>
      <li><b>Refunds reverse points.</b> Points from a refunded order are removed, with a record in your history.</li>
      <li><b>Points expire after 12 months.</b> One account per person, verified by mobile number.</li>
    </ul></div>
    <div className="sub-head"><h2>The full rulebook</h2></div>
    <div className="app-card rule-table">{RULEBOOK.map(([a, b]) => <div key={a} className="rule-row col"><b>{a}</b><small>{b}</small></div>)}</div>
    <Link to="/app/rewards/catalogue" className="btn btn-primary btn-block" style={{ marginTop: 6 }}>Browse rewards</Link>
  </div>
}
