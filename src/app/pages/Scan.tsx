import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import { productById, money } from '@/data/products'
import { analyse, findFace, loadFaceFinder, frameFrom, METRICS, OVAL, type MetricKey, type ScanResult } from '@/lib/skinscan'
import { fmtDate } from '@/lib/format'

type Step = 'intro' | 'camera' | 'scanning' | 'result'
const FOCUS: [MetricKey, string][] = [['radiance', 'Glow'], ['evenness', 'Even tone'], ['smoothness', 'Smoother texture'], ['calm', 'Less redness']]

/* Skin Scan: a selfie is measured on the phone and never uploaded. Scores are photo-based estimates. */
export function AppScan() {
  const nav = useNavigate(); const { state, actions } = useStore()
  const [step, setStep] = useState<Step>('intro'); const [focus, setFocus] = useState<MetricKey[]>(['radiance'])
  const [err, setErr] = useState(''); const [res, setRes] = useState<ScanResult | null>(null); const [shot, setShot] = useState('')
  const [saved, setSaved] = useState<{ points: number } | null>(null)
  const video = useRef<HTMLVideoElement>(null); const stream = useRef<MediaStream | null>(null); const file = useRef<HTMLInputElement>(null); const timer = useRef(0)
  const last = state.scans?.[0]
  const [prior, setPrior] = useState<typeof last | undefined>(undefined) // the scan before this one, captured before saving

  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null }
  const alive = useRef(true)
  useEffect(() => { alive.current = true; loadFaceFinder().catch(() => {}); return () => { alive.current = false; stop(); clearTimeout(timer.current) } }, [])

  const openCamera = async () => {
    setErr('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera')
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      stream.current = s; setStep('camera')
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = s; video.current.play().catch(() => {}) } })
    } catch { setErr('The camera is not available here. You can upload a selfie instead.') }
  }
  const run = async (frame: HTMLCanvasElement) => {
    setShot(frame.toDataURL('image/jpeg', 0.86)); setStep('scanning'); setSaved(null); setErr(''); setPrior(state.scans?.[0])
    // find the face while the scan animation plays; never show the result in under two seconds
    const [face] = await Promise.all([findFace(frame), new Promise(r => { timer.current = window.setTimeout(r, 2200) })])
    if (!alive.current) return
    const r = analyse(frame, focus, face)
    if (!r.ok) { setErr(r.error); setStep('intro'); return }
    setRes(r); setStep('result'); setSaved(actions.saveScan(r.scores, r.overall))
  }
  const capture = () => { const v = video.current; if (!v || !v.videoWidth) return; const frame = frameFrom(v, v.videoWidth, v.videoHeight, true); stop(); run(frame) }
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
    const url = URL.createObjectURL(f); const im = new Image()
    im.onload = () => { URL.revokeObjectURL(url); setErr(''); run(frameFrom(im, im.naturalWidth, im.naturalHeight)) }
    im.onerror = () => { URL.revokeObjectURL(url); setErr('That file could not be read as a photo.') }
    im.src = url
  }
  const again = () => { setRes(null); setErr(''); setStep('intro') }
  const toggle = (k: MetricKey) => setFocus(f => f.includes(k) ? f.filter(x => x !== k) : f.length >= 2 ? [f[1], k] : [...f, k])
  const Oval = () => <svg className="scan-oval" viewBox="0 0 100 125" preserveAspectRatio="none" aria-hidden="true"><ellipse cx={OVAL.cx * 100} cy={OVAL.cy * 125} rx={OVAL.rx * 100} ry={OVAL.ry * 125} /></svg>
  const picks = res ? Array.from(new Set([...METRICS].sort((a, b) => res.scores[a.key] - res.scores[b.key]).slice(0, 2).flatMap(m => m.products).concat('cream'))).slice(0, 3).map(id => productById(id)!) : []
  const lowest = res ? [...METRICS].sort((a, b) => res.scores[a.key] - res.scores[b.key])[0] : null

  return <div className={`scan ${step}`}>
    <div className="scan-head"><button className="icon-btn" aria-label="Back" onClick={() => { stop(); step === 'camera' ? setStep('intro') : nav(-1) }}><Icon name="chevron-left" /></button><b>Skin Scan</b><span style={{ width: 38 }} /></div>
    <input ref={file} type="file" accept="image/*" capture="user" hidden onChange={onFile} />

    {step === 'intro' && <div className="scan-body">
      <p className="eyebrow">On your phone, in seconds</p>
      <h1>See your skin today.</h1>
      <p className="scan-lead">Take a selfie and Kessora reads four things from the photo: radiance, tone, texture and redness. Then it shows a goal to work toward and the products that fit.</p>
      {err && <p className="scan-err" role="alert">{err}</p>}
      <div className="scan-block"><small>What do you want most? Choose up to two.</small><div className="scan-chips">{FOCUS.map(([k, l]) => <button key={k} className={focus.includes(k) ? 'on' : ''} onClick={() => toggle(k)}>{l}</button>)}</div></div>
      <ul className="scan-tips"><li><Icon name="sun" className="icon-sm" />Face a window. Daylight gives the truest reading.</li><li><Icon name="face" className="icon-sm" />Bare skin, hair off your face, no filter.</li><li><Icon name="lock" className="icon-sm" />Your photo stays on this phone. It is never uploaded.</li></ul>
      <div className="scan-actions"><button className="btn btn-primary" onClick={openCamera}>Open camera</button><button className="btn btn-secondary" onClick={() => file.current?.click()}>Upload a selfie</button></div>
      {last && <p className="tiny muted" style={{ textAlign: 'center', marginTop: 12 }}>Last scan {fmtDate(last.ts)} · overall {last.overall}</p>}
      <p className="scan-fine">A photo-based estimate for cosmetic guidance. It is not a medical assessment.</p>
    </div>}

    {step === 'camera' && <div className="scan-cam">
      <div className="scan-frame"><video ref={video} playsInline muted /><Oval /></div>
      <p>Fit your face inside the oval and look straight ahead.</p>
      <button className="scan-shutter" aria-label="Take photo" onClick={capture}><i /></button>
    </div>}

    {step === 'scanning' && <div className="scan-cam">
      <div className="scan-frame busy"><img src={shot} alt="" /><Oval /><span className="scan-line" /></div>
      <p>Reading radiance, tone, texture and redness…</p>
    </div>}

    {step === 'result' && res && <div className="scan-body result">
      <h1>Your skin today</h1>
      <p className="scan-lead">{lowest && res.scores[lowest.key] < 70 ? lowest.low : 'A balanced reading across the board.'} Overall {res.overall} out of 100{prior ? (res.overall === prior.overall ? `, the same as ${fmtDate(prior.ts)}` : `, ${res.overall > prior.overall ? 'up' : 'down'} ${Math.abs(res.overall - prior.overall)} since ${fmtDate(prior.ts)}`) : ''}.</p>
      <div className="scan-pair"><figure><img src={res.now} alt="Your selfie today" /><figcaption>Now</figcaption></figure><figure><img src={res.after} alt="An illustration of your goal" /><figcaption className="goal">Your goal</figcaption></figure></div>
      <div className="scan-metrics">
        <div className="scan-mhead"><span /><b>Now</b><b>Goal</b></div>
        {METRICS.map(m => <div key={m.key} className="scan-metric"><div><b>{m.label}</b><small>{m.what}</small></div><div className="scan-bar"><em>{res.scores[m.key]}%</em><span><i style={{ width: `${res.scores[m.key]}%` }} /></span></div><div className="scan-bar goal"><em>{res.goal[m.key]}%</em><span><i style={{ width: `${res.goal[m.key]}%` }} /></span></div></div>)}
      </div>
      {saved && saved.points > 0 && <p className="scan-saved"><Icon name="check-circle" className="icon-sm" />Saved to your history · +{saved.points} Glow Points for this week's scan</p>}
      {!state.member && <p className="scan-saved"><Icon name="info" className="icon-sm" /><Link to="/app/join">Join Glow Club</Link> to keep your scan history.</p>}
      <div className="sub-head"><h2>Your routine for this goal</h2><Link to="/app/routine">Build routine →</Link></div>
      <div className="scan-picks">{picks.map(p => <div key={p.id} className="scan-pick"><Link to={`/app/product/${p.slug}`}><img src={p.image} alt="" /></Link><div><b>{p.name}</b><small>{p.tagline}</small><span>{money(p.price)}</span></div><button className="btn btn-primary btn-sm" onClick={() => actions.addToCart(p.id)}>Add</button></div>)}</div>
      <div className="scan-actions"><button className="btn btn-secondary" onClick={again}>Scan again</button><Link to="/app" className="btn btn-primary">Done</Link></div>
      <p className="scan-fine">Scores are estimated from this photo on your phone and change with lighting. The goal picture is an illustration of the look you are working toward, not a predicted or promised result. This is not a medical assessment.</p>
    </div>}
  </div>
}

/** Home screen entry point. */
export function ScanCard() {
  const { state } = useStore(); const last = state.scans?.[0]
  return <Link to="/app/scan" className="scan-card"><span className="scan-card-ic"><Icon name="face" /></span><div><b>Skin Scan</b><small>{last ? `Last scan ${fmtDate(last.ts)} · overall ${last.overall}` : 'See your skin today, from a selfie'}</small></div><span className="scan-card-cta">{last ? 'Rescan' : 'Scan'}</span></Link>
}
