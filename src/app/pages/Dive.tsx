import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import { GAMES, dayKey } from '@/data/games'
import { DiveGame, DIVE_KINDS, DIVE_MAX_CATCH, DIVE_MAX_DEPTH, type DiveHud, type DiveResult } from '@/game/dive'
import { Sfx, loadImages } from '@/game/sfx'
import { asset } from '@/lib/asset'
import { n } from '@/lib/format'
import { GameResult, SoundIcon } from './Play'

const SPRITES = Object.fromEntries([...DIVE_KINDS.map(k => k.id), 'hook'].map(id => [id, asset(`/images/play/${id}.png`)]))
type Outcome = ReturnType<ReturnType<typeof useStore>['actions']['gameFinish']>

export function AppDive() {
  const { actions } = useStore(); const nav = useNavigate()
  const canvas = useRef<HTMLCanvasElement>(null); const game = useRef<DiveGame | null>(null); const sfx = useRef<Sfx | null>(null)
  const [sprites, setSprites] = useState<Record<string, HTMLImageElement> | null>(null)
  const [hud, setHud] = useState<DiveHud>({ phase: 'ready', depth: 0, maxDepth: 0, shields: 2, catches: 0, score: 0 })
  const [result, setResult] = useState<DiveResult | null>(null); const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [run, setRun] = useState(0); const [paused, setPaused] = useState(false)
  const [sound, setSound] = useState(() => { try { return localStorage.getItem('kessora-play-sound') !== 'off' } catch { return true } })
  const finish = useRef(actions.gameFinish); finish.current = actions.gameFinish

  useEffect(() => { loadImages(SPRITES).then(setSprites) }, [])
  useEffect(() => {
    if (!sprites || !canvas.current) return
    const s = new Sfx(!sound); sfx.current = s
    const g = new DiveGame(canvas.current, { seed: dayKey(), sprites, sfx: s, onHud: setHud, onEnd: r => { setResult(r); setOutcome(finish.current('dive', r.score, { depth: r.depth, catches: r.catches.length })) } })
    game.current = g
    const ro = new ResizeObserver(() => g.resize()); ro.observe(canvas.current)
    const vis = () => { if (document.hidden) { g.setPaused(true); setPaused(true) } }
    document.addEventListener('visibilitychange', vis)
    return () => { ro.disconnect(); document.removeEventListener('visibilitychange', vis); g.destroy(); s.destroy() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprites, run])
  useEffect(() => { if (sfx.current) sfx.current.muted = !sound; try { localStorage.setItem('kessora-play-sound', sound ? 'on' : 'off') } catch {} }, [sound])

  const again = () => { setResult(null); setOutcome(null); setPaused(false); setHud({ phase: 'ready', depth: 0, maxDepth: 0, shields: 2, catches: 0, score: 0 }); setRun(r => r + 1) }
  const togglePause = () => { const p = !paused; setPaused(p); game.current?.setPaused(p) }
  const playing = hud.phase === 'down' || hud.phase === 'up' || hud.phase === 'reel'
  const status = hud.phase === 'down' ? 'Diving · dodge everything' : hud.phase === 'up' ? 'Rising · touch to catch' : hud.phase === 'reel' ? 'Full line · reeling in' : ''

  return <div className="game dive">
    <canvas ref={canvas} className="game-canvas" aria-label="Glow Dive game" />
    <div className="ghud">
      <button className="ghud-btn" aria-label="Leave game" onClick={() => nav('/app/play')}><Icon name="chevron-left" /></button>
      <div className="ghud-stats">
        <div><small>Depth</small><b className="tnum">{hud.depth} m</b></div>
        <div><small>Shields</small><b className="gshields">{[0, 1].map(i => <i key={i} className={i < hud.shields ? 'on' : ''} />)}</b></div>
        <div><small>Catch</small><b className="tnum">{hud.catches}/{DIVE_MAX_CATCH}</b></div>
        <div><small>Score</small><b className="tnum">{n(hud.score)}</b></div>
      </div>
      <button className="ghud-btn" aria-label={sound ? 'Mute sound' : 'Turn sound on'} onClick={() => setSound(s => !s)}><SoundIcon on={sound} /></button>
    </div>
    {playing && <>
      <div className="gdepth" aria-hidden="true"><span style={{ height: `${Math.min(100, (hud.depth / DIVE_MAX_DEPTH) * 100)}%` }} /></div>
      <p className="gstatus">{status}</p>
      <div className="gbottom"><button className="gpill" onClick={togglePause}>{paused ? 'Resume' : 'Pause'}</button>{hud.phase === 'down' && hud.depth > 10 && <button className="gpill solid" onClick={() => game.current?.rise()}>Rise now</button>}</div>
    </>}
    {paused && playing && <div className="gsheet-wrap dim"><div className="gsheet small"><p className="eyebrow">Paused</p><h2>Take a breath.</h2><div className="gactions"><button className="btn btn-primary" onClick={togglePause}>Resume</button><button className="btn btn-secondary" onClick={() => nav('/app/play')}>Leave</button></div></div></div>}
    {hud.phase === 'ready' && !result && <div className="gsheet-wrap"><div className="gsheet">
      <p className="eyebrow">Kessora Play · Daily game</p>
      <h2>Glow Dive</h2>
      <p className="gsheet-lead">{GAMES.dive.blurb}</p>
      <ol className="ghow">
        <li><span>1</span><div><b>Dive</b>Drag anywhere to steer. Two bubble shields protect the dropper. The third hit sends you back up.</div></li>
        <li><span>2</span><div><b>Rise</b>On the way up, touch creatures to catch them. Up to ten ride the line.</div></li>
        <li><span>3</span><div><b>Go deep</b>Rare catches live deeper. Jellyfish and pufferfish knock a catch loose.</div></li>
      </ol>
      <div className="gkinds">{['salmon', 'arowana', 'lantern', 'pearl', 'chest'].map(id => { const k = DIVE_KINDS.find(x => x.id === id)!; return <span key={id}><img src={SPRITES[id]} alt="" /><b>{k.value}</b><small>{k.min} m+</small></span> })}</div>
      <div className="gactions"><button className="btn btn-primary" disabled={!sprites} onClick={() => game.current?.start()}>{sprites ? 'Start dive' : 'Loading'}</button></div>
      <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>Today's target {n(GAMES.dive.target)} · same sea for every member today</p>
    </div></div>}
    {result && <GameResult game="dive" score={result.score} outcome={outcome} onAgain={again} lines={[[`Catch (${result.catches.length})`, n(result.catchTotal)], [`Depth ${result.depth} m`, `+${n(result.depthBonus)}`], [`Shields left ${result.shieldsLeft}`, `+${n(result.shieldBonus)}`]]}>
      {result.catches.length > 0 && <div className="gcatch">{result.catches.map((c, i) => <span key={i} title={c.label}><img src={SPRITES[c.kind]} alt={c.label} /></span>)}</div>}
    </GameResult>}
  </div>
}
