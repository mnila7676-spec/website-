import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import type { Affiliate } from '@/store/types'
import { money } from '@/data/products'
import { asset } from '@/lib/asset'
import { n, fmtDate } from '@/lib/format'

const sum = (xs: number[]) => Math.round(xs.reduce((t, x) => t + x, 0) * 100) / 100
export const affStats = (a: Affiliate) => {
  const by = (st: string) => sum(a.sales.filter(s => s.status === st).map(s => s.commission))
  return { orders: a.sales.length, revenue: sum(a.sales.map(s => s.amount)), earned: sum(a.sales.map(s => s.commission)), pending: by('pending'), due: by('approved'), paid: by('paid'), conv: a.clicks ? (a.sales.length / a.clicks) * 100 : 0 }
}
export const creatorLink = (code: string) => `${location.origin}${import.meta.env.BASE_URL}?ref=${code}`

const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'Xiaohongshu', 'Blog or newsletter', 'Other']
const FAQ: [string, string][] = [
  ['Who can apply?', 'Anyone who talks about skincare to an audience that trusts them: creators, aestheticians, make-up artists, writers. Follower count matters less than how your audience responds.'],
  ['How is a sale tracked?', 'Each creator gets a personal link and code. When someone arrives through your link and orders within 30 days, the sale is credited to you.'],
  ['When am I paid?', 'Commission is confirmed once the return period has passed, then paid out monthly to the account you give us.'],
  ['Is there a fee or a minimum?', 'No. Joining is free and there is no sales target to stay in the Collective.'],
  ['Do I have to disclose the partnership?', 'Yes. Posts that use your link or code must be clearly marked as an affiliate partnership, in line with local advertising rules.'],
]

/* Public landing page for the affiliate programme, with the application form. */
export function Creators() {
  const { state, actions } = useStore(); const rate = state.admin.affiliateRate ?? 10
  const [f, setF] = useState({ name: '', email: '', platform: PLATFORMS[0], handle: '', audience: '', why: '' }); const [agree, setAgree] = useState(false); const [sent, setSent] = useState<Affiliate | null>(null); const [open, setOpen] = useState<number | null>(0)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const ok = f.name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(f.email.trim()) && f.handle.trim().length > 1 && agree
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!ok) return; setSent(actions.affiliateApply(f)) }
  return <div className="cc">
    <section className="cc-hero">
      <img src={asset('/images/k7/model.jpg')} alt="" />
      <div className="cc-hero-in">
        <p className="eyebrow">Affiliate programme</p>
        <h1>Kessora Creator Collective</h1>
        <p>For people whose skincare advice others actually follow. Share the Kessora routine you use and earn {rate}% on every order you send our way.</p>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}><a href="#apply" className="btn btn-primary btn-lg">Apply to join</a><Link to="/creators/portal" className="btn btn-light btn-lg">Creator sign in</Link></div>
      </div>
    </section>
    <div className="container">
      <div className="cc-stats" data-reveal><div><b>{rate}%</b><span>commission on every order</span></div><div><b>30 days</b><span>tracking window per click</span></div><div><b>Monthly</b><span>payouts, no minimum target</span></div><div><b>Free</b><span>to join, always</span></div></div>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">How it works</p><h2>From application to payout</h2></div>
        <div className="prog-steps four">
          <div><span>1</span><h3>Apply</h3><p>Tell us where you create and who follows you. We reply within a few working days.</p></div>
          <div><span>2</span><h3>Get your link</h3><p>Once approved, your portal gives you a personal link and code.</p></div>
          <div><span>3</span><h3>Share honestly</h3><p>Post the routine you really use. Every click and order shows in your dashboard.</p></div>
          <div><span>4</span><h3>Get paid</h3><p>Confirmed commission is paid out each month, with a full history in your portal.</p></div>
        </div>
      </section>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">What you get</p><h2>Built for creators, not coupon sites</h2></div>
        <div className="earn-grid cc-perks">
          {([['tag', 'Your own link and code', 'One link that works on every page of the site.'], ['bar-chart', 'A live dashboard', 'Clicks, orders, conversion and commission in one place.'], ['wallet', 'Clear payouts', 'See what is pending, approved and paid, and when.'], ['jar', 'Product to try', 'Approved creators are sent the routine before they post.'], ['calendar', 'Early launches', 'New products and campaign briefs before the public.'], ['users', 'A real contact', 'A person on the Kessora team, not a ticket queue.']] as const).map(([ic, t, b]) => <div key={t} className="earn-tile"><span className="earn-ic"><Icon name={ic} /></span><b>{t}</b><p>{b}</p></div>)}
        </div>
      </section>

      <section className="cc-apply" id="apply" data-reveal>
        <div className="cc-apply-copy"><p className="eyebrow">Apply</p><h2>Join the Collective</h2><p>It takes two minutes. We read every application.</p><ul className="benefit-list"><li><Icon name="check-circle" className="icon-sm" />No fee and no sales target</li><li><Icon name="check-circle" className="icon-sm" />{rate}% commission, paid monthly</li><li><Icon name="check-circle" className="icon-sm" />Your details are used only for this programme</li></ul></div>
        {sent ? <div className="cc-form cc-sent"><span className="reveal-check"><Icon name="check" /></span><h3>Application received</h3><p>Thank you, {sent.name.split(' ')[0]}. Your application is {sent.status === 'approved' ? 'approved' : 'with our team for review'}. Your portal is ready and will show your link as soon as you are approved.</p><Link to="/creators/portal" className="btn btn-primary">Open my portal</Link></div>
          : <form className="cc-form" onSubmit={submit} noValidate>
            <div className="cc-row"><div className="field"><label className="label" htmlFor="cc-name">Full name</label><input id="cc-name" className="input" value={f.name} onChange={set('name')} autoComplete="name" /></div><div className="field"><label className="label" htmlFor="cc-email">Email</label><input id="cc-email" className="input" type="email" value={f.email} onChange={set('email')} autoComplete="email" /></div></div>
            <div className="cc-row"><div className="field"><label className="label" htmlFor="cc-platform">Main platform</label><select id="cc-platform" className="input" value={f.platform} onChange={set('platform')}>{PLATFORMS.map(p => <option key={p}>{p}</option>)}</select></div><div className="field"><label className="label" htmlFor="cc-handle">Handle or link</label><input id="cc-handle" className="input" value={f.handle} onChange={set('handle')} placeholder="@yourname" /></div></div>
            <div className="field"><label className="label" htmlFor="cc-aud">Audience size (approximate)</label><input id="cc-aud" className="input" value={f.audience} onChange={set('audience')} placeholder="e.g. 12,000" inputMode="numeric" /></div>
            <div className="field"><label className="label" htmlFor="cc-why">What do you make, and why Kessora?</label><textarea id="cc-why" className="input" rows={3} value={f.why} onChange={set('why')} /></div>
            <label className="cc-agree"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /> <span>I agree to the programme terms and will mark affiliate posts clearly.</span></label>
            <button className="btn btn-primary btn-block btn-lg" disabled={!ok}>Send application</button>
            <p className="tiny muted" style={{ marginTop: 10 }}>Already applied? <Link to="/creators/portal" className="copper">Sign in to your portal</Link></p>
          </form>}
      </section>

      <section className="prog-sec" data-reveal>
        <div className="prog-head"><p className="eyebrow">Questions</p><h2>Before you apply</h2></div>
        <div className="faq">{FAQ.map(([q, ans], i) => <div key={q} className={`faq-item ${open === i ? 'open' : ''}`}><button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}><span>{q}</span><Icon name={open === i ? 'minus' : 'plus'} className="icon-sm" /></button>{open === i && <p>{ans}</p>}</div>)}</div>
      </section>
    </div>
    <div style={{ height: 40 }} />
  </div>
}

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return <button className="btn btn-light btn-sm" onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 1600) }}>{done ? 'Copied' : label}</button>
}

/* Creator portal: sign-in, then the dashboard. */
export function CreatorPortal() {
  const { state, actions } = useStore(); const me = state.affiliates.find(a => a.id === state.affiliateSession)
  const [email, setEmail] = useState(''); const [err, setErr] = useState('')
  if (!me) {
    const go = (e: React.FormEvent) => { e.preventDefault(); if (!actions.affiliateSignIn(email)) setErr('We could not find a creator account with that email. Check the address or apply to join.') }
    return <div className="container"><div className="cc-login">
      <p className="eyebrow">Kessora Creator Collective</p><h1>Creator sign in</h1>
      <p className="muted">Enter the email you applied with.</p>
      <form onSubmit={go}><div className="field"><label className="label" htmlFor="cp-email">Email</label><input id="cp-email" className="input" type="email" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} autoComplete="email" /></div>{err && <p className="cc-err" role="alert">{err}</p>}<button className="btn btn-primary btn-block btn-lg" disabled={!email.trim()}>Sign in</button></form>
      <p className="tiny muted" style={{ marginTop: 12 }}>In the live build, sign-in is confirmed by a one-time link sent to this email. This preview signs you in directly.</p>
      <div className="cc-demo"><b>Preview accounts</b><div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><button className="chip" onClick={() => actions.affiliateSignIn('maya@example.com')}>Approved creator</button><button className="chip" onClick={() => actions.affiliateSignIn('priya@example.com')}>Pending application</button></div></div>
      <p className="small" style={{ marginTop: 18 }}>Not a member of the Collective yet? <Link to="/creators#apply" className="copper">Apply to join</Link></p>
    </div><div style={{ height: 60 }} /></div>
  }
  const s = affStats(me); const link = creatorLink(me.code)
  // commission by week, last 8 weeks
  const weeks = Array.from({ length: 8 }, (_, i) => { const end = Date.now() - (7 - i) * 7 * 864e5; const start = end - 7 * 864e5; return sum(me.sales.filter(x => { const t = new Date(x.ts).getTime(); return t > start && t <= end }).map(x => x.commission)) })
  const max = Math.max(1, ...weeks)
  const nextPay = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5).toLocaleDateString('en-SG', { day: 'numeric', month: 'long' })
  return <div className="container"><div className="cp">
    <div className="cp-head"><div><p className="eyebrow">Kessora Creator Collective</p><h1>Hello, {me.name.split(' ')[0]}</h1><p className="muted">{me.platform} · {me.handle} · {me.rate}% commission</p></div><div className="row" style={{ gap: 10 }}><span className={`cp-status ${me.status}`}>{me.status === 'approved' ? 'Approved' : me.status === 'pending' ? 'Under review' : 'Not approved'}</span><button className="btn btn-light btn-sm" onClick={() => actions.affiliateSignOut()}>Sign out</button></div></div>

    {me.status === 'pending' && <div className="cp-note"><Icon name="clock" /><div><b>Your application is being reviewed</b><p>Applied {fmtDate(me.appliedAt)}. We reply within a few working days. Your link and code switch on as soon as you are approved.</p></div></div>}
    {me.status === 'rejected' && <div className="cp-note"><Icon name="info" /><div><b>We could not approve this application</b><p>Thank you for applying. You are welcome to apply again when your channel has grown.</p></div></div>}

    {me.status === 'approved' && <>
      <div className="cp-link">
        <div><small>Your referral link</small><b className="cp-url">{link}</b><div className="row" style={{ gap: 8, marginTop: 10 }}><Copy text={link} label="Copy link" /><a className="btn btn-light btn-sm" href={link} target="_blank" rel="noreferrer">Test link</a></div></div>
        <div><small>Your code</small><b className="cp-code">{me.code}</b><div className="row" style={{ gap: 8, marginTop: 10 }}><Copy text={me.code} label="Copy code" /></div></div>
      </div>
      <div className="cp-kpis">
        <div><small>Clicks</small><b className="tnum">{n(me.clicks)}</b><span>all time</span></div>
        <div><small>Sales</small><b className="tnum">{n(s.orders)}</b><span>{s.conv.toFixed(1)}% of clicks</span></div>
        <div><small>Sales value</small><b className="tnum">{money(s.revenue)}</b><span>before commission</span></div>
        <div className="hl"><small>Commission earned</small><b className="tnum">{money(s.earned)}</b><span>{me.rate}% of sales</span></div>
      </div>
      <div className="cp-grid">
        <div className="cp-panel"><h3>Commission, last 8 weeks</h3><div className="cp-bars">{weeks.map((v, i) => <div key={i}><span style={{ height: `${Math.max(3, (v / max) * 100)}%` }} title={money(v)} /><i>{i === 7 ? 'This wk' : `-${7 - i}`}</i></div>)}</div></div>
        <div className="cp-panel"><h3>Payout status</h3>
          <ul className="cp-pay"><li><span>Pending confirmation</span><b className="tnum">{money(s.pending)}</b></li><li><span>Approved, in next payout</span><b className="tnum">{money(s.due)}</b></li><li><span>Paid to date</span><b className="tnum">{money(s.paid)}</b></li></ul>
          <p className="tiny muted">Next payout on {nextPay}. Sales are confirmed after the 14-day return period.</p>
        </div>
      </div>
      <div className="cp-panel"><h3>Recent sales</h3>
        {me.sales.length ? <div className="cp-table"><table><thead><tr><th>Date</th><th>Order</th><th>Sale</th><th>Commission</th><th>Status</th></tr></thead><tbody>{me.sales.slice().sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 12).map(x => <tr key={x.id}><td>{fmtDate(x.ts)}</td><td className="tnum">{x.orderId}</td><td className="tnum">{money(x.amount)}</td><td className="tnum">{money(x.commission)}</td><td><span className={`cp-tag ${x.status}`}>{x.status}</span></td></tr>)}</tbody></table></div> : <p className="small muted">No sales yet. Share your link to get started.</p>}
      </div>
      <div className="cp-panel"><h3>Payout history</h3>
        {me.payouts.length ? <div className="cp-table"><table><thead><tr><th>Date</th><th>Reference</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead><tbody>{me.payouts.map(p => <tr key={p.id}><td>{fmtDate(p.ts)}</td><td className="tnum">{p.id}</td><td>{p.method}</td><td className="tnum">{money(p.amount)}</td><td><span className={`cp-tag ${p.status}`}>{p.status}</span></td></tr>)}</tbody></table></div> : <p className="small muted">No payouts yet.</p>}
      </div>
    </>}
  </div><div style={{ height: 60 }} /></div>
}
