import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { useStore } from '@/store/store'
import { GAMES, GAME_LIST, dailyBoard, dayKey, msToReset, type GameId, type BoardRow } from '@/data/games'
import { n } from '@/lib/format'
import { asset } from '@/lib/asset'
import { Podium } from '@/components/Podium'

export const fmtReset = (ms: number) => { const h = Math.floor(ms / 3600000); const m = Math.floor((ms % 3600000) / 60000); return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m` }
export function useReset() { const [ms, setMs] = useState(msToReset()); useEffect(() => { const t = window.setInterval(() => setMs(msToReset()), 30000); return () => clearInterval(t) }, []); return fmtReset(ms) }

/** Your identity and best score for today's board. */
export function useBoard(game: GameId) {
  const { state } = useStore(); const date = dayKey()
  const best = state.games?.best[date]?.[game] ?? 0
  const m = state.member
  const you = best > 0 ? { name: m ? (m.nickname || `${m.firstName} ${m.lastName[0] ?? ''}.`) : 'You', initials: m ? (m.firstName[0] + (m.lastName[0] ?? '')).toUpperCase() : 'YO', score: best } : null
  const rows = dailyBoard(game, date, you, state.demoSeeded ? 'Amelia K.' : undefined)
  return { rows, best, rank: rows.find(r => r.you)?.rank ?? null, plays: state.games?.plays[date]?.[game] ?? 0, rewarded: state.games?.rewarded[date] ?? [] }
}

export function BoardList({ rows, limit = 10, from = 0 }: { rows: BoardRow[]; limit?: number; from?: number }) {
  const top = rows.slice(from, limit); const me = rows.find(r => r.you)
  const Row = ({ r }: { r: BoardRow }) => <li className={`brow ${r.you ? 'you' : ''} ${r.rank <= 3 ? 'top' : ''}`}><span className="brank">{r.rank <= 3 ? <Icon name={r.rank === 1 ? 'crown' : 'medal'} className="icon-sm" /> : r.rank}</span><span className="bavatar">{r.initials}</span><span className="bname">{r.you ? `${r.name} (you)` : r.name}</span><b className="tnum">{n(r.score)}</b></li>
  return <ol className="board">{top.map(r => <Row key={r.name + r.rank} r={r} />)}{me && me.rank > limit && <><li className="bgap" aria-hidden="true">···</li><Row r={me} /></>}</ol>
}

function GameCard({ id }: { id: GameId }) {
  const g = GAMES[id]; const b = useBoard(id); const hit = b.best >= g.target
  return <Link to={g.to} className="gcard">
    <span className="gcard-img"><img src={g.cover} alt="" /><span className="gcard-tag">Daily</span>{b.rank && <span className="gcard-rank">#{b.rank} today</span>}</span>
    <div className="gcard-body">
      <div className="between"><h3>{g.name}</h3><span className="gcard-pts">+{g.playPts + g.targetPts} pts</span></div>
      <p>{g.tagline}</p>
      <div className="gbar"><span style={{ width: `${Math.min(100, (b.best / g.target) * 100)}%` }} /></div>
      <div className="between gcard-meta"><span>{b.best ? `Best today ${n(b.best)}` : 'Not played today'}</span><span>{hit ? 'Target reached' : `Target ${n(g.target)}`}</span></div>
      <span className="gcard-cta">{b.plays ? 'Play again' : 'Play now'}</span>
    </div>
  </Link>
}

function PlayTile({ id }: { id: GameId }) {
  const g = GAMES[id]; const b = useBoard(id)
  return <Link to={g.to} className="ptile"><span className="ptile-img"><img src={g.cover} alt="" />{b.rank && <i>#{b.rank}</i>}</span><b>{g.name}</b><small>{b.best ? `Best today ${n(b.best)}` : `Play for +${g.playPts + g.targetPts} pts`}</small></Link>
}
/** Compact daily game block for the home screen. */
export function PlayStrip() {
  const { d } = useStore(); const reset = useReset(); const g = GAMES.crush; const b = useBoard('crush')
  return <div className="pstrip">
    <div className="sub-head"><h2>Daily game</h2><Link to="/app/play">Daily board →</Link></div>
    <Link to={g.to} className="pwide"><span className="pwide-img"><img src={g.cover} alt="" />{b.rank && <i>#{b.rank} today</i>}</span><div><b>{g.name}</b><small>{b.best ? `Best today ${n(b.best)}` : `Play for +${g.playPts + g.targetPts} pts`}</small><span className="pwide-cta">{b.plays ? 'Play again' : 'Play now'}</span></div></Link>
    <div className="pstrip-more one"><Link to="/app/spin"><Icon name="compass" className="icon-sm" /><span>Glow Spin<small>{d.spunToday ? 'Back tomorrow' : 'One free spin today'}</small></span><Icon name="chevron" className="icon-sm" /></Link></div>
    <p className="tiny muted" style={{ marginTop: 8 }}>The board resets in {reset}. Free to play.</p>
  </div>
}

export function AppPlay() {
  const { state, d } = useStore(); const reset = useReset(); const g = GAMES.crush
  const board = useBoard('crush')
  const date = dayKey(); const earnedToday = (state.games?.rewarded[date] ?? []).filter(k => k.startsWith('crush:')).reduce((t, k) => t + (k.endsWith(':play') ? g.playPts : g.targetPts), 0)
  return <div className="screen play">
    <div className="screen-head"><div><p className="eyebrow">Kessora Play</p><h1>Daily game</h1></div><span className="pill pill-outline"><Icon name="clock" className="icon-sm" /> Resets in {reset}</span></div>
    <p className="small muted" style={{ marginBottom: 14 }}>Free to play, as many times as you like. Your best score of the day goes on the board.</p>
    <div className="gstats"><div><b className="tnum">{earnedToday}<small>/{g.playPts + g.targetPts}</small></b><span>Play points today</span></div><div><b className="tnum">{board.best ? n(board.best) : '0'}</b><span>Best today</span></div><div><b className="tnum">{board.rank ? `#${board.rank}` : '–'}</b><span>Your rank</span></div></div>
    <div className="gcards"><GameCard id="crush" /></div>

    <div className="sub-head"><h2>Today's leaderboard</h2><Link to="/app/leaderboard">Club ranking →</Link></div>
    <div className="app-card board-card">
      <Podium rows={board.rows.slice(0, 3).map(r => ({ name: r.name, initials: r.initials, value: r.score, you: r.you }))} />
      {board.rank ? <div className="board-you"><span>Your rank today</span><b>#{board.rank}</b><span className="tnum">{n(board.best)} pts</span></div> : <div className="board-you empty"><span>Play {g.name} to join today's board</span><Link to={g.to} className="btn btn-primary btn-sm">Play</Link></div>}
      <BoardList rows={board.rows} from={3} limit={12} />
      <p className="tiny muted" style={{ marginTop: 10 }}>The board resets at midnight. In this preview the other members' scores are simulated.</p>
    </div>

    <div className="sub-head"><h2>Also today</h2></div>
    <div className="gmore">
      <Link to="/app/spin" className="gmini"><img src={asset('/images/k7/popup.jpg')} alt="" /><div><b>Glow Spin</b><small>{d.spunToday ? 'Spun today. Back tomorrow.' : 'One free spin every day'}</small></div><Icon name="chevron" className="icon-sm" /></Link>
      <Link to="/app/wallet" className="gmini"><img src={asset('/images/rewards/voucher.jpg')} alt="" /><div><b>Wallet</b><small>{state.member ? `${n(d.available)} pts for power-ups and shop credit` : 'Points for power-ups and shop credit'}</small></div><Icon name="chevron" className="icon-sm" /></Link>
    </div>
    <div className="app-card grules"><b>How play points work</b><ul><li>{g.name} pays {g.playPts} points for your first finished board of the day.</li><li>Beat the daily target for {g.targetPts} more. Replays never pay again.</li><li>Power-ups cost Glow Points from your wallet, up to three a board.</li><li>No purchase, no paid retries with money, no prizes of chance.</li></ul><Link to="/app/rewards/rules" className="rule-link">How points work</Link></div>
  </div>
}

/** Shared end-of-game sheet. */
export function GameResult({ game, score, lines, outcome, onAgain, children }: { game: GameId; score: number; lines: [string, string][]; outcome: { points: number; rank: number | null; best: number; isBest: boolean; board: BoardRow[] } | null; onAgain: () => void; children?: React.ReactNode }) {
  const nav = useNavigate(); const { state } = useStore(); const g = GAMES[game]; const hit = score >= g.target
  return <div className="gsheet-wrap"><div className="gsheet">
    <p className="eyebrow">{g.name} · {hit ? 'Target reached' : 'Run complete'}</p>
    <div className="gscore tnum">{n(score)}</div>
    <div className="gchips">{outcome?.isBest && <span className="gchip gold">New best today</span>}{outcome?.rank && <span className="gchip">#{outcome.rank} on the daily board</span>}{state.member ? (outcome && outcome.points > 0 ? <span className="gchip brown">+{outcome.points} Glow Points</span> : <span className="gchip mute">Points already earned today</span>) : <span className="gchip mute">Join Glow Club to earn points</span>}</div>
    {children}
    <ul className="glines">{lines.map(([l, v]) => <li key={l}><span>{l}</span><b className="tnum">{v}</b></li>)}</ul>
    <div className="gbar big"><span style={{ width: `${Math.min(100, (score / g.target) * 100)}%` }} /></div>
    <p className="tiny muted" style={{ textAlign: 'center', margin: '6px 0 14px' }}>{hit ? `You beat today's target of ${n(g.target)}.` : `${n(g.target - score)} more to reach today's target of ${n(g.target)}.`}</p>
    {outcome && <Podium rows={outcome.board.slice(0, 3).map(r => ({ name: r.name, initials: r.initials, value: r.score, you: r.you }))} />}
    <div className="gactions"><button className="btn btn-primary" onClick={onAgain}>Play again</button><button className="btn btn-secondary" onClick={() => nav('/app/play')}>Daily board</button></div>
    {!state.member && <Link to="/app/join" className="t-join">Join Glow Club to save your scores</Link>}
  </div></div>
}

export const SoundIcon = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.5h3l4-3.5v12l-4-3.5H4z" />{on ? <><path d="M15 9a4 4 0 010 6" /><path d="M17.5 6.5a7.5 7.5 0 010 11" /></> : <path d="M15.5 9.5l5 5m0-5l-5 5" />}</svg>
