import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import { GAMES, dayKey } from '@/data/games'
import { CrushGame, CRUSH_TYPES, CRUSH_W, CRUSH_H, type CrushHud, type CrushResult } from '@/game/crush'
import { Sfx, loadImages } from '@/game/sfx'
import { asset } from '@/lib/asset'
import { n } from '@/lib/format'
import { GameResult, SoundIcon } from './Play'

const MOVES = 24
const SPRITES = Object.fromEntries([...CRUSH_TYPES, 't-gem'].map(id => [id, asset(`/images/play/${id}.png`)]))
type Outcome = ReturnType<ReturnType<typeof useStore>['actions']['gameFinish']>

export function AppCrush() {
  const { actions } = useStore(); const nav = useNavigate()
  const canvas = useRef<HTMLCanvasElement>(null); const game = useRef<CrushGame | null>(null); const sfx = useRef<Sfx | null>(null)
  const [sprites, setSprites] = useState<Record<string, HTMLImageElement> | null>(null)
  const [hud, setHud] = useState<CrushHud>({ score: 0, moves: MOVES, chain: 0, busy: false })
  const [result, setResult] = useState<CrushResult | null>(null); const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [run, setRun] = useState(0); const [started, setStarted] = useState(false)
  const [sound, setSound] = useState(() => { try { return localStorage.getItem('kessora-play-sound') !== 'off' } catch { return true } })
  const finish = useRef(actions.gameFinish); finish.current = actions.gameFinish
  const target = GAMES.crush.target

  useEffect(() => { loadImages(SPRITES).then(setSprites) }, [])
  useEffect(() => {
    if (!sprites || !canvas.current || !started) return
    const s = new Sfx(!sound); sfx.current = s
    const g = new CrushGame(canvas.current, { seed: dayKey(), moves: MOVES, sprites, sfx: s, onHud: setHud, onEnd: r => { setResult(r); setOutcome(finish.current('crush', r.score, { chain: r.maxChain })) } })
    game.current = g
    const ro = new ResizeObserver(() => g.resize()); ro.observe(canvas.current)
    return () => { ro.disconnect(); g.destroy(); s.destroy() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprites, run, started])
  useEffect(() => { if (sfx.current) sfx.current.muted = !sound; try { localStorage.setItem('kessora-play-sound', sound ? 'on' : 'off') } catch {} }, [sound])

  const again = () => { setResult(null); setOutcome(null); setHud({ score: 0, moves: MOVES, chain: 0, busy: false }); setRun(r => r + 1) }
  const pct = Math.min(100, (hud.score / (target * 1.5)) * 100)

  return <div className="game crush">
    <div className="ghud light">
      <button className="ghud-btn" aria-label="Leave game" onClick={() => nav('/app/play')}><Icon name="chevron-left" /></button>
      <div className="crush-title"><small>Kessora Play</small><b>Beauty Crush</b></div>
      <button className="ghud-btn" aria-label={sound ? 'Mute sound' : 'Turn sound on'} onClick={() => setSound(s => !s)}><SoundIcon on={sound} /></button>
    </div>
    <div className="crush-stats">
      <div><small>Score</small><b className="tnum">{n(hud.score)}</b></div>
      <div className="mid"><small>Moves</small><b className={`tnum ${hud.moves <= 5 ? 'low' : ''}`}>{hud.moves}</b></div>
      <div><small>Target</small><b className="tnum">{n(target)}</b></div>
    </div>
    <div className="crush-bar"><span style={{ width: `${pct}%` }} />{[1 / 3, 2 / 3, 1].map((p, i) => <i key={i} className={hud.score >= target * 1.5 * p ? 'on' : ''} style={{ left: `${p * 100}%` }}><Icon name="star" className="icon-sm" /></i>)}</div>
    <div className="crush-board" style={{ aspectRatio: `${CRUSH_W} / ${CRUSH_H}` }}><canvas ref={canvas} aria-label="Beauty Crush board" /></div>
    <div className="crush-foot"><button className="gpill line" onClick={() => game.current?.hint()}>Hint</button><button className="gpill line" onClick={again}>Restart</button><span className="tiny muted">Swipe a piece, or tap two neighbours.</span></div>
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
      <div className="gactions"><button className="btn btn-primary" disabled={!sprites} onClick={() => setStarted(true)}>{sprites ? 'Start playing' : 'Loading'}</button></div>
      <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>{MOVES} moves · no timer · today's target {n(target)}</p>
    </div></div>}
    {result && <GameResult game="crush" score={result.score} outcome={outcome} onAgain={again} lines={[['Pieces cleared', n(result.cleared)], ['Longest cascade', `${result.maxChain} step${result.maxChain === 1 ? '' : 's'}`], ['Moves used', String(result.movesUsed)]]} />}
  </div>
}
