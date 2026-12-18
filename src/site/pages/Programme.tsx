import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { RewardCard } from '@/components/ui'
import { TierProgress, PrivilegeCard, MembershipPanel, WalletPanel } from '@/components/Club'
import { useStore, tiersView } from '@/store/store'
import { REWARDS } from '@/data/rewards'
import { POINT_VALUE_SGD } from '@/data/club'
import { GAMES } from '@/data/games'
import { money } from '@/data/products'
import { asset } from '@/lib/asset'
import { n } from '@/lib/format'

const FAQ: [string, string][] = [
  ['How do I start earning?', 'Create a free Kessora account. Your welcome points land straight away, and every order you place while signed in earns points automatically.'],
  ['What are my points worth?', '200 Glow Points take S$1 off as wallet credit at checkout. You can also exchange points for vouchers, minis, full sizes and experiences in the rewards catalogue.'],
  ['When do points from an order arrive?', 'Points are added when the order is placed and confirmed once it is delivered. If an order is returned or refunded, the points from it are taken back.'],
  ['Do points expire?', 'Points stay valid for 12 months from the day they are earned. Your wallet always shows what is due to expire in the next 90 days.'],
  ['How much of an order can I pay with points?', 'Wallet credit can cover up to half the value of the items in an order. Delivery is paid normally, and you still earn points on the part you pay.'],
  ['Why do games and spins have a daily limit?', 'Play points are a thank-you for showing up, so they are capped each day and each month. The main way to earn is still buying and sharing the products you love.'],
  ['How do tiers work?', 'Tiers move on tier points, which come from purchases and successful referrals only. A tier is kept for 12 months once you reach it.'],
  ['What is Ritual & Privilege?', 'A monthly members-only offer. Buy any item in a calendar month and that month\'s privilege is unlocked with your order, once per member.'],
]

/* The Kessora Rewards programme page: how it works, ways to earn, ways to redeem, tiers. */
export function Programme() {
  const { state, d } = useStore(); const a = state.admin; const [open, setOpen] = useState<number | null>(0)
  const ppd = a.pointsPerDollar ?? 10; const g = GAMES.crush
  const earn: [string, string, string, string, string][] = [
    ['bag', 'Shop Kessora', `${ppd} pts per S$1`, 'On everything you pay for, multiplied by your tier.', '/shop'],
    ['sparkle', 'Create an account', `${n(a.welcomePoints ?? 500)} pts`, 'A welcome balance the moment you join.', '/join'],
    ['gift', 'First order', `${n(a.firstPurchaseBonus ?? 500)} pts`, 'A one-time bonus on top of the order points.', '/shop'],
    ['compass', 'Daily Glow Spin', '2 to 15 pts', 'One free spin every day in the member app.', '/app/spin'],
    ['jar', 'Play Beauty Crush', `up to ${g.playPts + g.targetPts} pts a day`, 'Finish the daily board, then beat the target.', '/app/play'],
    ['users', 'Refer a friend', `${n(a.referralReward ?? 2000)} pts`, `They get ${a.friendDiscount ?? 15}% off their first order. You are rewarded once it qualifies.`, '/glow-club#refer'],
    ['star', 'Review a product', `${n(a.missionPoints?.review ?? 150)} pts`, 'For a verified review of something you bought.', '/account/orders'],
    ['face', 'Complete your skin profile', `${n(a.missionPoints?.['skin-profile'] ?? 200)} pts`, 'So recommendations fit your skin.', '/skin-solutions'],
  ]
  const ladder = [1000, 2000, 4000, 10000]
  const featured = ['voucher-10', 'mini-cleanser', 'travel-serum', 'discovery-set'].map(id => REWARDS.find(r => r.id === id)).filter(Boolean) as typeof REWARDS
  const picks = featured.length >= 3 ? featured : REWARDS.filter(r => r.points > 0).slice(0, 4)
  const tiers = tiersView(state).filter(t => t.key !== 'ambassador')
  return <div className="prog">
    <section className="prog-hero">
      <img src={asset('/images/k7/collection.jpg')} alt="" />
      <div className="prog-hero-in">
        <p className="eyebrow">Kessora Rewards</p>
        <h1>Good skin habits, rewarded.</h1>
        <p>Earn Glow Points when you shop, play and share. Spend them as credit on your next order, or save up for something special.</p>
        {state.member
          ? <div className="prog-me"><div><small>Your balance</small><b className="tnum">{n(d.available)} pts</b><span>worth {money(d.available * POINT_VALUE_SGD)}</span></div><div><small>Your tier</small><b>{d.tier.name}</b><span>{d.tier.multiplier}x points</span></div><Link to="/account/wallet" className="btn btn-primary">Open my wallet</Link></div>
          : <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}><Link to="/join" className="btn btn-primary btn-lg">Join free</Link><Link to="/sign-in" className="btn btn-light btn-lg">Sign in</Link></div>}
      </div>
    </section>

    <div className="container">
      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">How it works</p><h2>Three steps, no small print games</h2></div>
        <div className="prog-steps">
          <div><span>1</span><h3>Join</h3><p>Create a free account and start with {n(a.welcomePoints ?? 500)} welcome points.</p></div>
          <div><span>2</span><h3>Earn</h3><p>Collect {ppd} points for every S$1 you spend, plus points for playing, reviewing and referring.</p></div>
          <div><span>3</span><h3>Redeem</h3><p>Use points as credit at checkout or exchange them for rewards. 200 points = S$1.</p></div>
        </div>
      </section>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">Ways to earn</p><h2>Points for the things you already do</h2></div>
        <div className="earn-grid">{earn.map(([ic, t, pts, blurb, to]) => <Link key={t} to={to} className="earn-tile"><span className="earn-ic"><Icon name={ic} /></span><b>{t}</b><strong>{pts}</strong><p>{blurb}</p></Link>)}</div>
        <p className="tiny muted" style={{ marginTop: 14 }}>Play, spin and check-in points are limited to {n(60)} a day and {n(1200)} a month. Purchase and referral points are never capped. <Link to="/app/rewards/rules" className="copper">Full points rules</Link></p>
      </section>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">Ways to redeem</p><h2>Spend them your way</h2></div>
        <div className="redeem">
          <div className="redeem-credit">
            <div><h3>Wallet credit</h3><p>Take money off any order at checkout, in steps of S$1.</p></div>
            <ul className="ladder">{ladder.map(p => <li key={p} className={state.member && d.available >= p ? 'on' : ''}><span className="tnum">{n(p)} pts</span><i /><b>{money(p * POINT_VALUE_SGD)} off</b></li>)}</ul>
            <Link to="/shop" className="btn btn-primary">Shop with credit</Link>
          </div>
          <div className="redeem-list">
            <div className="between"><h3>From the catalogue</h3><Link to="/rewards/all" className="t-link">All rewards</Link></div>
            <div className="rgrid redeem-grid">{picks.map(r => <RewardCard key={r.id} reward={r} />)}</div>
          </div>
        </div>
        <div className="redeem-power"><span className="earn-ic"><Icon name="sparkle" /></span><div><b>Game power-ups</b><p>Points also buy extra moves and a Glow burst in Beauty Crush, from 80 points.</p></div><Link to="/app/play" className="btn btn-light btn-sm">Play</Link></div>
      </section>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">Membership tiers</p><h2>The more you glow, the more you get</h2></div>
        <TierProgress />
        {a.tiersPending && <div className="ph-banner" style={{ marginTop: 18 }}><b>Placeholder content</b><span>Tier names and benefits are temporary until the final ones are confirmed.</span></div>}
        <div className="tiers3">{tiers.map(t => <div key={t.key} className={`tcard ${state.member && d.tier.key === t.key ? 'on' : ''}`}>{a.tiersPending && <span className="ph-tag">Placeholder</span>}<span className="tcard-ic" style={{ color: t.color }}><Icon name={t.icon} /></span><h3>{t.name}</h3><p className="tcard-min">{t.key === 'glow' ? 'Free to join' : `${n(a.thresholds[t.key as 'radiant' | 'luminous'])} tier points`}</p><p className="tcard-x">{t.multiplier}x points on purchases</p><ul>{t.benefits.slice(0, 4).map(b => <li key={b}><Icon name="check" className="icon-sm" />{b}</li>)}</ul>{state.member && d.tier.key === t.key && <span className="tcard-you">Your tier</span>}</div>)}</div>
        <div style={{ textAlign: 'center', marginTop: 20 }}><Link to="/membership" className="t-link">See all membership benefits</Link></div>
      </section>

      <section className="prog-sec" data-reveal><PrivilegeCard /></section>

      <section className="prog-refer" data-reveal>
        <img src={asset('/images/k7/ritual-5.jpg')} alt="" />
        <div><p className="eyebrow">Refer &amp; Glow</p><h2>Give {a.friendDiscount ?? 15}% off. Get {n(a.referralReward ?? 2000)} points.</h2><p>Share your code. Your friend saves on their first order and you are rewarded once it is delivered and kept.</p><Link to={state.member ? '/account/referrals' : '/join'} className="btn btn-primary">{state.member ? 'Get my referral code' : 'Join to refer'}</Link></div>
      </section>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">Questions</p><h2>Good to know</h2></div>
        <div className="faq">{FAQ.map(([q, ans], i) => <div key={q} className={`faq-item ${open === i ? 'open' : ''}`}><button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}><span>{q}</span><Icon name={open === i ? 'minus' : 'plus'} className="icon-sm" /></button>{open === i && <p>{ans}</p>}</div>)}</div>
      </section>
    </div>
    <div style={{ height: 40 }} />
  </div>
}

export function Membership() {
  return <div className="container">
    <div className="page-hero"><p className="eyebrow">Membership</p><h1>Kessora membership tiers</h1><p>One free membership, with more given back as you stay. Your tier sets how fast you earn and what you can unlock.</p></div>
    <MembershipPanel />
    <div style={{ height: 60 }} />
  </div>
}

export function AccountWallet() { return <WalletPanel /> }
