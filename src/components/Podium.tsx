import React from 'react'
import { Icon } from './Icon'
import { n } from '@/lib/format'

export interface PodiumRow { name: string; initials: string; value: number; you?: boolean }

/* Top three on a podium: gold in the middle, silver left, bronze right.
   Steps rise in, avatars settle, the crown floats and a light crosses the gold ring. */
export function Podium({ rows, unit = 'pts', dark }: { rows: PodiumRow[]; unit?: string; dark?: boolean }) {
  const order: [PodiumRow | undefined, number][] = [[rows[1], 2], [rows[0], 1], [rows[2], 3]]
  return <div className={`pod3 ${dark ? 'dark' : ''}`} role="list" aria-label="Top three">
    {order.map(([r, rank]) => r ? <div key={rank} role="listitem" className={`pod3-col r${rank} ${r.you ? 'you' : ''}`}>
      <div className="pod3-av">
        {rank === 1 && <span className="pod3-crown"><Icon name="crown" /></span>}
        <span className="pod3-ring"><b>{r.initials}</b></span>
        <i className="pod3-medal" aria-label={`Rank ${rank}`}>{rank}</i>
      </div>
      <b className="pod3-name">{r.you ? 'You' : r.name}</b>
      <small className="tnum">{n(r.value)} {unit}</small>
      <div className="pod3-step"><span>{rank === 1 ? '1st' : rank === 2 ? '2nd' : '3rd'}</span></div>
    </div> : <div key={rank} className="pod3-col empty" />)}
  </div>
}
