import { asset } from '@/lib/asset'
import { LEADERS } from './community'

export type GameId = 'dive' | 'crush'
export interface GameConfig { id: GameId; name: string; tagline: string; blurb: string; target: number; playPts: number; targetPts: number; cover: string; to: string; unit: string }

/* Daily games. Free to play, unlimited attempts, best score of the day counts.
   Points are paid once per game per day, so replaying never earns more. */
export const GAMES: Record<GameId, GameConfig> = {
  dive: { id: 'dive', name: 'Glow Dive', tagline: 'Dive deep. Rise with treasure.', blurb: 'Steer the dropper past the reef, then catch up to ten creatures on the way back up.', target: 1800, playPts: 5, targetPts: 10, cover: asset('/images/play/cover-dive.jpg'), to: '/app/play/dive', unit: 'pts' },
  crush: { id: 'crush', name: 'Beauty Crush', tagline: 'Match three. Build the glow.', blurb: 'Swap neighbouring pieces to match three or more before your moves run out.', target: 4000, playPts: 5, targetPts: 10, cover: asset('/images/play/cover-crush.jpg'), to: '/app/play/crush', unit: 'pts' },
}
/* Beauty Crush is the one live game. Glow Dive is kept in the code but hidden from members. */
export const GAME_LIST: GameConfig[] = [GAMES.crush]

/* Power-ups are bought with Glow Points from the wallet. Up to three per board. */
export type PowerUpId = 'moves' | 'burst'
export const POWERUPS: Record<PowerUpId, { id: PowerUpId; name: string; blurb: string; cost: number }> = {
  moves: { id: 'moves', name: '+5 moves', blurb: 'Five more moves on this board', cost: 120 },
  burst: { id: 'burst', name: 'Glow burst', blurb: 'Tap a piece to clear the 3 by 3 around it', cost: 80 },
}
export const MAX_POWERUPS = 3

export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10)
export function hash32(str: string) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
export function mulberry32(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/** Milliseconds until the daily board resets at local midnight. */
export const msToReset = () => { const n = new Date(); const t = new Date(n); t.setHours(24, 0, 0, 0); return t.getTime() - n.getTime() }

const EXTRA = [['Rachel T.', 'RT'], ['Jia Hui L.', 'JL'], ['Siti N.', 'SN'], ['Kavya P.', 'KP'], ['Wei Ling C.', 'WC'], ['Farah A.', 'FA'], ['Yuki M.', 'YM'], ['Dana S.', 'DS']]
export interface BoardRow { name: string; initials: string; score: number; you: boolean; rank: number }

/** The daily board. Without a backend the other players are simulated: each gets a
 *  stable score for the day, derived from the date, so the board is the same all day. */
export function dailyBoard(game: GameId, date: string, you?: { name: string; initials: string; score: number } | null, excludeName?: string): BoardRow[] {
  const cfg = GAMES[game]
  const pool = [...LEADERS.map(l => [l.name, l.initials]), ...EXTRA].filter(([n]) => n !== excludeName)
  const rows = pool.map(([name, initials]) => {
    const r = mulberry32(hash32(`${game}:${date}:${name}`)); const skill = r(); const luck = r()
    // most players land between 55% and 150% of target; a few standouts reach about 2.1x
    const mult = 0.55 + skill * 0.75 + Math.pow(luck, 3) * 0.8
    return { name, initials, score: Math.round((cfg.target * mult) / 10) * 10, you: false, rank: 0 }
  })
  if (you && you.score > 0) rows.push({ ...you, you: true, rank: 0 })
  rows.sort((a, b) => b.score - a.score || (a.you ? -1 : 1))
  return rows.map((r, i) => ({ ...r, rank: i + 1 }))
}
