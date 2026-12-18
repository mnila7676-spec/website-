import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import { GAMES, POWERUPS, MAX_POWERUPS, dayKey, type PowerUpId } from '@/data/games'
import { CrushGame, CRUSH_TYPES, CRUSH_W, CRUSH_H, type CrushHud, type CrushResult } from '@/game/crush'
import { Sfx, loadImages } from '@/game/sfx'
import { asset } from '@/lib/asset'
import { n } from '@/lib/format'
import { GameResult, SoundIcon } from './Play'

const MOVES = 24
const SPRITES = Object.fromEntries([...CRUSH_TYPES, 't-gem'].map(id => [id, asset(`/images/play/${id}.png`)]))
const HUD0: CrushHud = { score: 0, moves: MOVES, chain: 0, busy: false, armed: false, over: false }
type Outcome = ReturnType<ReturnType<typeof useStore>['actions']['gameFinish']>

export function AppCrush() {
  const { state, d, actions } = useStore(); const nav = useNavigate()
  const canvas = useRef<HTMLCanvasElement>(null); const game = useRef<CrushGame | null>(null); const sfx = useRef<Sfx | null>(null); const music = useRef<HTMLAudioElement | null>(null)
  const [sprites, setSprites] = useState<Record<string, HTMLImageElement> | null>(null)
  const [hud, setHud] = useState<CrushHud>(HUD0)
  const [result, setResult] = useState<CrushResult | null>(null); const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [run, setRun] = useState(0); const [started, setStarted] = useState(false); const [used, setUsed] = useState(0)
  // sound is one clear switch for music and effects; it stays off until the member has tapped something
  const [sound, setSound] = useState(() => { try { return localStorage.getItem('kessora-play-sound') !== 'off' } catch { return true } })
  const finish = useRef(actions.gameFinish); finish.current = actions.gameFinish
  const buy = useRef(actions.buyPowerUp); buy.current = actions.buyPowerUp
  const target = GAMES.crush.target

  useEffect(() => { loadImages(SPRITES).then(setSprites) }, [])
  // background music: created silent, started only from a tap (Start playing or the sound button)
  useEffect(() => {
    const a = new Audio(asset('/audio/crush-loop.mp3')); a.loop = true; a.volume = 0.3; a.preload = 'none'; music.current = a
    const vis = () => { if (document.hidden) a.pause(); else if (soundRef.current && startedRef.current) a.play().catch(() => {}) }
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); a.pause(); a.src = ''; music.current = null }
  }, [])
  const soundRef = useRef(sound); soundRef.current = sound; const startedRef = useRef(started); startedRef.current = started
  useEffect(() => {
    if (!sprites || !canvas.current || !started) return
    const s = new Sfx(!soundRef.current); sfx.current = s
    const g = new CrushGame(canvas.current, { seed: dayKey(), moves: MOVES, sprites, sfx: s, onHud: setHud, onBurstUsed: () => { buy.current('burst'); setUsed(u => u + 1) }, onEnd: r => { setResult(r); setOutcome(finish.current('crush', r.score, { chain: r.maxChain })) } })
    game.current = g
    const ro = new ResizeObserver(() => g.resize()); ro.observe(canvas.current)
    return () => { ro.disconnect(); g.destroy(); s.destroy() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprites, run, started])
  useEffect(() => { try { localStorage.setItem('kessora-play-sound', sound ? 'on' : 'off') } catch {} }, [sound])

  const start = () => { setStarted(true); if (sound) music.current?.play().catch(() => {}) }
  const toggleSound = () => { const on = !sound; setSound(on); if (sfx.current) sfx.current.muted = !on; const a = music.current; if (a) { if (on && started) a.play().catch(() => {}); else a.pause() } }
  const again = () => { setResult(null); setOutcome(null); setHud(HUD0); setUsed(0); setRun(r => r + 1) }
  const power = (id: PowerUpId) => {
    if (!game.current || hud.over || hud.busy || used >= MAX_POWERUPS) return
    if (!state.member) { nav('/app/join'); return }
    if (d.available < POWERUPS[id].cost) { actions.buyPowerUp(id); return } // shows the "need more points" message
    if (id === 'moves') { if (actions.buyPowerUp('moves') && game.current.addMoves(5)) setUsed(u => u + 1) }
    else game.current.armBurst() // charged when the burst is actually used
  }
  const pct = Math.min(100, (hud.score / (target * 1.5)) * 100)
  const left = MAX_POWERUPS - used

  return <div className="game crush">
    <div className="ghud light">
      <button className="ghud-btn" aria-label="Leave game" onClick={() => nav('/app/play')}><Icon name="chevron-left" /></button>
      <div className="crush-title"><small>Kessora Play</small><b>Beauty Crush</b></div>
      <button className={`gsound ${sound ? 'on' : ''}`} aria-pressed={sound} aria-label={sound ? 'Sound is on. Tap to mute.' : 'Sound is muted. Tap to turn on.'} onClick={toggleSound}><SoundIcon on={sound} /><span>{sound ? 'Sound on' : 'Muted'}</span></button>
    </div>
    <div className="crush-stats">
      <div><small>Score</small><b className="tnum">{n(hud.score)}</b></div>
      <div className="mid"><small>Moves</small><b className={`tnum ${hud.moves <= 5 ? 'low' : ''}`}>{hud.moves}</b></div>
      <div><small>Target</small><b className="tnum">{n(target)}</b></div>
    </div>
    <div className="crush-bar"><span style={{ width: `${pct}%` }} />{[1 / 3, 2 / 3, 1].map((p, i) => <i key={i} className={hud.score >= target * 1.5 * p ? 'on' : ''} style={{ left: `${p * 100}%` }}><Icon name="star" className="icon-sm" /></i>)}</div>
    <div className={`crush-board ${hud.armed ? 'armed' : ''}`} style={{ aspectRatio: `${CRUSH_W} / ${CRUSH_H}` }}><canvas ref={canvas} aria-label="Beauty Crush board" />{hud.armed && <p className="crush-armed">Tap any piece to burst the 3 by 3 around it</p>}</div>
    <div className="crush-power">
      <div className="crush-power-head"><b>Power-ups</b><span>{state.member ? `${n(d.available)} pts in your wallet · ${left} left this board` : 'Join Glow Club to use power-ups'}</span></div>
      <div className="crush-power-row">{(Object.keys(POWERUPS) as PowerUpId[]).map(id => { const pu = POWERUPS[id]; const off = !started || hud.over || hud.busy || left <= 0 || (id === 'burst' && hud.armed); return <button key={id} className="pu" disabled={off} onClick={() => power(id)}><span className="pu-ic"><Icon name={id === 'moves' ? 'plus' : 'sparkle'} className="icon-sm" /></span><span className="pu-txt"><b>{pu.name}</b><small>{pu.blurb}</small></span><span className="pu-cost">{pu.cost} pts</span></button> })}</div>
    </div>
    <div className="crush-foot"><button className="gpill line" onClick={() => game.current?.hint()}>Hint</button><button className="gpill line" onClick={again}>Restart</button><Link to="/app/wallet" className="tiny muted">Wallet</Link></div>
    {!started && <div className="gsheet-wrap"><div className="gsheet">
      <p className="eyebrow">Kessora Play · Daily game</p>
      <h2>Beauty Crush</h2>
      <p className="gsheet-lead">{GAMES.crush.blurb}</p>
      <ol className="ghow">
        <li><span>3</span><div><b>Match three</b>Line up three or more of the same piece to clear them.</div></li>
        <li><span>4</span><div><b>Match four</b>Makes a line piece that clears a whole row or column.</div></li>
        <li><span>5</span><div><b>Match five</b>Makes an amethyst that clears every piece of one kind. An L or T makes a burst.</div></li>
      </ol>
      <div className="gkinds">{CRUSH_TYPES.map(id => <span key={id}><img src={SPRITES[id]} alt="" /></span>)}</div>
      <button className={`gsound wide ${sound ? 'on' : ''}`} aria-pressed={sound} onClick={toggleSound}><SoundIcon on={sound} /><span>{sound ? 'Music and sound: on' : 'Music and sound: muted'}</span></button>
      <div className="gactions"><button className="btn btn-primary" disabled={!sprites} onClick={start}>{sprites ? 'Start playing' : 'Loading'}</button></div>
      <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>{MOVES} moves · no timer · today's target {n(target)}</p>
    </div></div>}
    {result && <GameResult game="crush" score={result.score} outcome={outcome} onAgain={again} lines={[['Pieces cleared', n(result.cleared)], ['Longest cascade', `${result.maxChain} step${result.maxChain === 1 ? '' : 's'}`], ['Moves used', String(result.movesUsed)], ['Power-ups used', String(used)]]} />}
  </div>
}
