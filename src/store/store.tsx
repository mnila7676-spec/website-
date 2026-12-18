import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import type { State, Member, RacePick, LedgerEntry, CartItem, Order, Redemption, Review, Referral, AuditEntry, UserActivity, AdminSettings, Affiliate, AffiliateSale, Privilege } from './types'
import { PRODUCTS, productById, POINTS_PER_DOLLAR, FREE_SHIPPING_THRESHOLD, SHIPPING_FEE } from '@/data/products'
import { REWARDS, rewardById } from '@/data/rewards'
import { TIERS, tierFor, nextTier, MILESTONES, MISSIONS, STREAK_BONUS, DAILY_ENGAGEMENT_CAP, MONTHLY_ENGAGEMENT_CAP, WELCOME_POINTS, WEEKLY_CHALLENGES, ACHIEVEMENTS, LESSONS, LEADERBOARD_PURCHASE_CAP, SPIN_PRIZES, REFERRAL_MILESTONES, REFERRAL_STATES, DEFAULT_THRESHOLDS, FIRST_PURCHASE_BONUS, REFERRAL_REWARD, FRIEND_DISCOUNT, QUALIFICATION_DAYS } from '@/data/club'
import { GAMES, POWERUPS, dailyBoard, type GameId, type PowerUpId } from '@/data/games'
import { POINT_VALUE_SGD } from '@/data/club'
import type { ReferralStatus } from '@/data/club'
import { LEADERS } from '@/data/community'

const KEY = 'kessora-glow-club-v4'
export const uid = () => Math.random().toString(36).slice(2, 10)
export const today = (d = new Date()) => d.toISOString().slice(0, 10)
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d }
export const isoDaysAgo = (n: number) => daysAgo(n).toISOString()
export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7)
export const weekKey = (d = new Date()) => { const t = new Date(d); const day = (t.getDay() + 6) % 7; t.setDate(t.getDate() - day); return t.toISOString().slice(0, 10) }

const defaultAdmin = (): AdminSettings => ({
  tickerEnabled: true, scrollModalEnabled: true, giftDrawerEnabled: true, modalScrollPercent: 30, modalDelaySeconds: 4,
  missionPoints: Object.fromEntries(MISSIONS.map(m => [m.id, m.points])),
  rewardStock: Object.fromEntries(REWARDS.map(r => [r.id, r.stock])),
  hiddenActivity: [], approvedActivity: ['a16'], activityTypes: { redeem: true, earn: true, tier: true, streak: true, milestone: true, order: true, achievement: true },
  announcement: '',
  pointsPerDollar: POINTS_PER_DOLLAR, welcomePoints: WELCOME_POINTS, firstPurchaseBonus: FIRST_PURCHASE_BONUS, referralReward: REFERRAL_REWARD, friendDiscount: FRIEND_DISCOUNT, qualificationDays: QUALIFICATION_DAYS, referralLimit: 5,
  thresholds: { ...DEFAULT_THRESHOLDS },
  race: { win: 10, podium: 40, dailyCap: 50, freeEntries: 3, enabled: true },
  privilege: { enabled: true, title: 'A deluxe Bounce & Firm Cream, on us', body: 'Buy any item this month and a deluxe 15 g PDRN Bounce & Firm Cream is added to your order, free.', terms: 'One Ritual & Privilege per member per calendar month. Unlocks with your first order of the month. Not exchangeable for cash.' },
  tierContent: {}, tiersPending: true, creditCapPercent: 50, affiliateRate: 10,
})
/* Creator Collective demo data: two approved creators with history and two applications awaiting review. */
function seedAffiliates(): Affiliate[] {
  const sales = (amounts: number[], rate: number, startDaysAgo: number, step: number): AffiliateSale[] => amounts.map((amount, i) => { const age = startDaysAgo - i * step; return { id: 'AS-' + (1000 + i) + '-' + startDaysAgo, ts: isoDaysAgo(Math.max(1, age)), orderId: 'KS-' + (2100 + i * 7 + startDaysAgo), amount, commission: Math.round(amount * rate) / 100, status: age > 45 ? 'paid' as const : age > 14 ? 'approved' as const : 'pending' as const } })
  const paidOf = (ss: AffiliateSale[]) => Math.round(ss.filter(x => x.status === 'paid').reduce((t, x) => t + x.commission, 0) * 100) / 100
  const maya = sales([265, 98, 118, 525, 98, 265, 58, 118, 216, 98, 265, 138, 78, 265, 118, 98], 10, 92, 6)
  const darren = sales([98, 265, 118, 98, 525, 265, 58, 98, 138, 265, 98, 118, 265, 78, 98, 265, 118, 525, 98, 128, 265, 98], 10, 88, 4)
  return [
    { id: 'af-maya', name: 'Maya Lim', email: 'maya@example.com', platform: 'Instagram', handle: '@mayaglows', audience: '48,000', why: 'Skincare routines for humid weather.', code: 'MAYA10', status: 'approved', appliedAt: isoDaysAgo(104), approvedAt: isoDaysAgo(101), rate: 10, clicks: 1842, sales: maya, payouts: [{ id: 'AP-1', ts: isoDaysAgo(40), amount: paidOf(maya), status: 'paid', method: 'PayNow' }] },
    { id: 'af-darren', name: 'Darren Koh', email: 'darren@example.com', platform: 'TikTok', handle: '@darrenskin', audience: '121,000', why: 'Honest ingredient breakdowns for men.', code: 'DARREN10', status: 'approved', appliedAt: isoDaysAgo(96), approvedAt: isoDaysAgo(94), rate: 10, clicks: 3410, sales: darren, payouts: [{ id: 'AP-2', ts: isoDaysAgo(40), amount: paidOf(darren), status: 'paid', method: 'Bank transfer' }] },
    { id: 'af-priya', name: 'Priya Sharma', email: 'priya@example.com', platform: 'YouTube', handle: 'Priya Skin Diaries', audience: '18,500', why: 'Long-form reviews after four weeks of use.', code: 'PRIYA10', status: 'pending', appliedAt: isoDaysAgo(2), rate: 10, clicks: 0, sales: [], payouts: [] },
    { id: 'af-hana', name: 'Hana Sato', email: 'hana@example.com', platform: 'Instagram', handle: '@hana.dailyskin', audience: '6,200', why: 'A small, loyal following that asks me what I use.', code: 'HANA10', status: 'pending', appliedAt: isoDaysAgo(1), rate: 10, clicks: 0, sales: [], payouts: [] },
  ]
}
export const initialState = (): State => ({
  version: 1, member: null, ledger: [], cart: [], wishlist: [], orders: [], routine: { am: [], pm: [] }, routineLog: {}, checkins: [],
  missionsDone: {}, lessonsDone: [], reviews: [], referrals: [], redemptions: [], savedRewards: [], achievements: {}, weeklyBonusClaimed: [], spins: {}, streakShields: 0, seenAchievements: [], race: { picks: [], entries: {} }, games: { best: {}, plays: {}, rewarded: {}, allTime: {} }, scans: [],
  affiliates: seedAffiliates(), affiliateSession: null, refVisit: null, privileges: [],
  userActivity: [], audit: [], admin: defaultAdmin(), prompts: { barDismissed: false, rewardReveal: false, giftDrawerSeenFor: [] },
})

/* ---------- Demo member (Amelia K.) ---------- */
export function demoState(base: State): State {
  const m: Member = {
    id: 'demo', memberId: 'KS-24870', firstName: 'Amelia', lastName: 'Koh', email: 'amelia@example.com', mobile: '+65 9123 4567',
    joinedAt: '2024-03-12T09:00:00.000Z', birthday: '1994-06-18', skinProfile: { type: 'Combination', concerns: ['dullness', 'dehydration'], goal: 'Even, radiant tone' },
    consent: { marketing: true, publicActivity: true, push: true }, addresses: [{ id: 'ad1', label: 'Home', line1: '12 Duxton Hill', line2: '#03-01', postal: '089596', isDefault: true }],
    referralCode: 'AMELIA-GLOW', oneForOneUsed: true, welcomeSeen: true, storeVisited: true,
  }
  const L: LedgerEntry[] = []
  const add = (n: number, type: LedgerEntry['type'], source: string, points: number, note: string, lb = true) => L.push({ id: uid(), ts: isoDaysAgo(n), type, source, points, note, leaderboardEligible: lb })
  add(560, 'earn', 'welcome', 500, 'Welcome to Glow Club')
  add(555, 'earn', 'order', 1880, 'Order KS-1042 · The Complete Ritual')
  add(555, 'earn', 'bonus', 500, 'First purchase bonus')
  add(540, 'earn', 'profile', 200, 'Skin profile completed')
  add(520, 'earn', 'order', 850, 'Order KS-1103 · VC Glow Boost Dual-Action Serum')
  add(490, 'earn', 'review', 150, 'Verified review · VC Glow Boost Dual-Action Serum')
  add(440, 'earn', 'order', 900, 'Order KS-1188 · PDRN Bounce & Firm Cream')
  add(380, 'earn', 'order', 2625, 'Order KS-1240 · The Essential 3')
  add(350, 'earn', 'weekly', 150, '7-Day Barrier Reset completed')
  add(290, 'earn', 'order', 850, 'Order KS-1302 · VA Firming Micro-Sculpt Serum')
  add(260, 'earn', 'order', 725, 'Order KS-1355 · Youth-Activate Serum')
  add(150, 'earn', 'order', 900, 'Order KS-1466 · PDRN Bounce & Firm Cream')
  add(120, 'earn', 'order', 850, 'Order KS-1520 · VC Glow Boost Dual-Action Serum')
  add(80, 'earn', 'order', 2625, 'Order KS-1588 · The Complete Ritual')
  add(40, 'earn', 'order', 725, 'Order KS-1634 · VC Glow Boost Dual-Action Serum')
  add(30, 'earn', 'monthly', 300, 'Glow Together completed')
  const friends: [string, string, number][] = [['Sofia T.', 'sofia@example.com', 475], ['Chloe D.', 'chloe@example.com', 400], ['Mei Lin W.', 'mei@example.com', 330], ['Hannah K.', 'hannah@example.com', 260], ['Priya N.', 'priya@example.com', 200], ['Jasmine O.', 'jasmine@example.com', 140], ['Aisha R.', 'aisha@example.com', 90], ['Nadia S.', 'nadia@example.com', 35]]
  const referrals: Referral[] = friends.map(([name, email, n], i) => { add(n, 'earn', 'referral', 2000, `Refer & Glow · ${name} qualified`); if (i + 1 === 3) add(n, 'earn', 'referral-bonus', 1000, 'Glow Circle · 3 friends bonus'); if (i + 1 === 5) add(n, 'earn', 'referral-bonus', 2000, 'Glow Giver · 5 friends bonus'); return { id: uid(), name, email, ts: isoDaysAgo(n + 12), status: 'rewarded' as ReferralStatus, rewardedAt: isoDaysAgo(n) } })
  referrals.push({ id: uid(), name: 'Rina P.', email: 'rina@example.com', ts: isoDaysAgo(9), status: 'pending' }, { id: uid(), name: 'Tessa L.', email: 'tessa@example.com', ts: isoDaysAgo(3), status: 'registered' })
  for (let d = 20; d >= 1; d--) { add(d, 'earn', 'checkin', 5 + (STREAK_BONUS[Math.min(7, 21 - d)] ?? 0), 'Daily check-in'); if (d % 2 === 0) add(d, 'earn', 'routine', 10, 'AM + PM routine'); if (d % 5 === 0) add(d, 'earn', 'learn', 15, 'Learn & Earn') }
  add(410, 'spend', 'reward', -1200, 'Redeemed · Coffee or Matcha')
  add(320, 'spend', 'reward', -4000, 'Redeemed · S$20 Kessora Voucher')
  add(240, 'spend', 'reward', -9000, 'Redeemed · Kessora Discovery Set')
  add(170, 'spend', 'reward', -1200, 'Redeemed · Coffee or Matcha')
  add(20, 'spend', 'reward', -2000, 'Redeemed · Express Delivery + Coffee')
  // Land on the proposal's 12,480 balance: expire or bonus the remainder
  const bal = L.reduce((t, e) => t + e.points, 0); const diff = bal - 12480
  if (diff > 0) add(15, 'expire', 'expiry', -diff, 'Points expired · earned over 12 months ago', false)
  else if (diff < 0) add(90, 'earn', 'milestone', -diff, 'Birthday bonus · June 2026')
  const checkins: string[] = []; for (let d = 6; d >= 0; d--) checkins.push(today(daysAgo(d)))
  const routineLog: State['routineLog'] = {}; for (let d = 12; d >= 1; d--) routineLog[today(daysAgo(d))] = { am: isoDaysAgo(d), pm: isoDaysAgo(d) }
  const orders: Order[] = [
    { id: 'KS-1634', ts: isoDaysAgo(40), items: [{ productId: 'serum', qty: 1, price: 88 }], subtotal: 88, discount: 0, shipping: 0, total: 88, status: 'delivered', pointsEarned: 725, address: '12 Duxton Hill #03-01', pointsAt: 1.25 },
    { id: 'KS-1588', ts: isoDaysAgo(80), items: [{ productId: 'complete-7', qty: 1, price: 598 }], subtotal: 598, discount: 0, shipping: 0, total: 598, status: 'delivered', pointsEarned: 2625, address: '12 Duxton Hill #03-01', pointsAt: 1.25 },
    { id: 'KS-1520', ts: isoDaysAgo(120), items: [{ productId: 'serum', qty: 1, price: 88 }], subtotal: 88, discount: 0, shipping: 0, total: 88, status: 'delivered', pointsEarned: 1100, address: '12 Duxton Hill #03-01', pointsAt: 1.25 },
    { id: 'KS-1466', ts: isoDaysAgo(150), items: [{ productId: 'cream', qty: 1, price: 108 }], subtotal: 108, discount: 0, shipping: 0, total: 108, status: 'delivered', pointsEarned: 1350, address: '12 Duxton Hill #03-01', pointsAt: 1.25 },
  ]
  const redemptions: Redemption[] = [
    { id: uid(), rewardId: 'coffee', ts: isoDaysAgo(20), points: 1200, status: 'used', code: 'GLOW-7F2K' },
    { id: uid(), rewardId: 'express-delivery', ts: isoDaysAgo(20), points: 800, status: 'approved', code: 'EXP-9A1M' },
    { id: uid(), rewardId: 'coffee', ts: isoDaysAgo(170), points: 1200, status: 'used', code: 'GLOW-2B8X' },
    { id: uid(), rewardId: 'ritual-set', ts: isoDaysAgo(240), points: 9000, status: 'used', code: 'SET-2K1P' },
    { id: uid(), rewardId: 'voucher-20', ts: isoDaysAgo(320), points: 4000, status: 'used', code: 'KES-20-4TQ' },
  ]
  const ach: Record<string, string> = { 'first-glow': isoDaysAgo(500), 'glow-getter': isoDaysAgo(420), 'spa-retreat': isoDaysAgo(150), 'ritual-regular': isoDaysAgo(0), 'streak-7': isoDaysAgo(0), 'review-maven': isoDaysAgo(490), 'referral-circle': isoDaysAgo(470), 'barrier-reset': isoDaysAgo(350), 'first-order': isoDaysAgo(555), 'first-redeem': isoDaysAgo(410), 'radiant': isoDaysAgo(420), 'luminous': isoDaysAgo(150), 'weekend-ready': isoDaysAgo(120), 'referral-3': isoDaysAgo(330), 'referral-5': isoDaysAgo(200), 'glow-together': isoDaysAgo(30), 'skin-profile': isoDaysAgo(540), 'complete-ritual': isoDaysAgo(380), 'routine-builder': isoDaysAgo(550), 'store-visit': isoDaysAgo(300), 'learner': isoDaysAgo(300), 'anniversary': isoDaysAgo(188), 'first-spin': isoDaysAgo(3), 'race-first': isoDaysAgo(2) }
  return {
    ...base, member: m, ledger: L, orders, redemptions, checkins, routineLog, achievements: ach, demoSeeded: true,
    routine: { am: ['cleanser', 'essence', 'serum', 'cream'], pm: ['cleanser', 'essence', 'renew-serum', 'sculpt-serum', 'cream'], savedAt: isoDaysAgo(550) },
    reviews: [{ id: uid(), productId: 'serum', rating: 5, text: 'Two weeks in and my skin looks lit from within.', ts: isoDaysAgo(490), verified: true, orderId: 'KS-1103' }],
    referrals,
    spins: { [today(daysAgo(1))]: 'p20', [today(daysAgo(2))]: 'p10', [today(daysAgo(3))]: 'p50' },
    race: { picks: [{ roundId: 'R-DEMO1', roundIndex: 0, win: 'serum', ts: isoDaysAgo(1), settled: true, result: ['serum', 'essence', 'cream', 'cleanser'], points: 100 }, { roundId: 'R-DEMO2', roundIndex: 0, win: 'cream', podium: ['cream', 'serum', 'essence'], ts: isoDaysAgo(1), settled: true, result: ['essence', 'cream', 'serum', 'cleanser'], points: 0 }, { roundId: 'R-DEMO3', roundIndex: 0, win: 'essence', ts: isoDaysAgo(2), settled: true, result: ['essence', 'cleanser', 'serum', 'cream'], points: 100 }], entries: {} }, streakShields: 1, seenAchievements: Object.keys(ach),
    lessonsDone: ['barrier', 'layering', 'spf'], prompts: { barDismissed: true, rewardReveal: false, giftDrawerSeenFor: [] },
    userActivity: [{ id: uid(), type: 'referral', text: 'You welcomed your 8th friend to Kessora', ts: isoDaysAgo(35), icon: 'users' }, { id: uid(), type: 'redeem', text: 'You redeemed a Glow reward', ts: isoDaysAgo(20), icon: 'coffee' }],
  }
}

export type JoinInput = Omit<Member, 'id' | 'memberId' | 'joinedAt' | 'referralCode' | 'oneForOneUsed' | 'welcomeSeen' | 'storeVisited' | 'addresses' | 'consent'> & { consent?: Partial<Member['consent']> }
/* ---------- Actions ---------- */
type Action =
  | { type: 'HYDRATE'; state: State }
  | { type: 'SIGN_IN_DEMO' } | { type: 'SIGN_OUT' }
  | { type: 'JOIN'; member: JoinInput }
  | { type: 'UPDATE_MEMBER'; patch: Partial<Member> }
  | { type: 'EARN'; source: string; points: number; note: string; leaderboardEligible?: boolean }
  | { type: 'SPEND'; source: string; points: number; note: string }
  | { type: 'LEDGER'; entry: LedgerEntry }
  | { type: 'CART_ADD'; productId: string; qty?: number; gift?: boolean } | { type: 'CART_SET'; productId: string; qty: number } | { type: 'CART_REMOVE'; productId: string } | { type: 'CART_CLEAR' }
  | { type: 'WISH_TOGGLE'; productId: string }
  | { type: 'ORDER_PLACE'; order: Order }
  | { type: 'ROUTINE_SET'; am: string[]; pm: string[] }
  | { type: 'ROUTINE_LOG'; slot: 'am' | 'pm' }
  | { type: 'CHECKIN' }
  | { type: 'MISSION_DONE'; id: string }
  | { type: 'LESSON_DONE'; id: string }
  | { type: 'REVIEW_ADD'; review: Review }
  | { type: 'REFERRAL_ADD'; referral: Referral } | { type: 'REFERRAL_SET'; id: string; status: Referral['status'] }
  | { type: 'REDEEM'; redemption: Redemption } | { type: 'REDEMPTION_SET'; id: string; status: Redemption['status']; note?: string }
  | { type: 'SAVE_REWARD'; id: string }
  | { type: 'ACHIEVE'; id: string }
  | { type: 'WEEKLY_CLAIM'; key: string }
  | { type: 'PROMPT'; patch: Partial<State['prompts']> }
  | { type: 'ACTIVITY_ADD'; item: UserActivity }
  | { type: 'AUDIT'; entry: AuditEntry }
  | { type: 'ADMIN'; patch: Partial<AdminSettings> }
  | { type: 'AFF_ADD'; affiliate: Affiliate }
  | { type: 'AFF_PATCH'; id: string; patch: Partial<Affiliate> }
  | { type: 'AFF_SESSION'; id: string | null }
  | { type: 'REF_VISIT'; visit: State['refVisit'] }
  | { type: 'PRIVILEGE'; privilege: Privilege }
  | { type: 'APPROVE'; id: string; approve: boolean; note?: string }
  | { type: 'ORDER_STATUS'; id: string; status: Order['status'] }
  | { type: 'STREAK_PROTECT'; month: string; day: string; useShield?: boolean }
  | { type: 'SPIN'; prizeId: string }
  | { type: 'SEEN_ACHIEVEMENTS'; ids: string[] }
  | { type: 'GAME_RESULT'; game: GameId; score: number; rewards: string[] }
  | { type: 'SCAN_SAVE'; scan: State['scans'][0] }
  | { type: 'RACE_PICK'; pick: RacePick }
  | { type: 'RACE_SETTLE'; roundId: string; result: string[]; points: number }
  | { type: 'RESET' }

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'HYDRATE': return a.state
    case 'SIGN_IN_DEMO': return demoState({ ...initialState(), admin: s.admin, audit: s.audit })
    case 'SIGN_OUT': return { ...initialState(), admin: s.admin, audit: s.audit, prompts: { ...s.prompts, rewardReveal: false }, affiliates: s.affiliates, affiliateSession: s.affiliateSession, refVisit: s.refVisit }
    case 'JOIN': {
      const { consent: c, ...rest } = a.member
      const m: Member = { ...rest, id: uid(), memberId: 'KS-' + Math.floor(20000 + Math.random() * 79999), joinedAt: new Date().toISOString(), referralCode: (a.member.firstName.toUpperCase() + '-GLOW').replace(/\s/g, ''), oneForOneUsed: false, welcomeSeen: false, storeVisited: false, addresses: [], consent: { marketing: c?.marketing ?? true, publicActivity: c?.publicActivity ?? false, push: c?.push ?? true } }
      const welcome: LedgerEntry = { id: uid(), ts: new Date().toISOString(), type: 'earn', source: 'welcome', points: WELCOME_POINTS, note: 'Welcome to Glow Club', leaderboardEligible: true }
      return { ...s, member: m, ledger: [...s.ledger, welcome], prompts: { ...s.prompts, rewardReveal: true } }
    }
    case 'UPDATE_MEMBER': return s.member ? { ...s, member: { ...s.member, ...a.patch } } : s
    case 'EARN': return { ...s, ledger: [...s.ledger, { id: uid(), ts: new Date().toISOString(), type: 'earn', source: a.source, points: a.points, note: a.note, leaderboardEligible: a.leaderboardEligible ?? true }] }
    case 'SPEND': return { ...s, ledger: [...s.ledger, { id: uid(), ts: new Date().toISOString(), type: 'spend', source: a.source, points: -Math.abs(a.points), note: a.note, leaderboardEligible: false }] }
    case 'LEDGER': return { ...s, ledger: [...s.ledger, a.entry] }
    case 'CART_ADD': {
      const ex = s.cart.find(c => c.productId === a.productId && !!c.gift === !!a.gift)
      if (ex) return { ...s, cart: s.cart.map(c => c === ex ? { ...c, qty: c.qty + (a.qty ?? 1) } : c) }
      return { ...s, cart: [...s.cart, { productId: a.productId, qty: a.qty ?? 1, gift: a.gift }] }
    }
    case 'CART_SET': return { ...s, cart: s.cart.map(c => c.productId === a.productId && !c.gift ? { ...c, qty: Math.max(1, a.qty) } : c) }
    case 'CART_REMOVE': return { ...s, cart: s.cart.filter(c => c.productId !== a.productId) }
    case 'CART_CLEAR': return { ...s, cart: [] }
    case 'WISH_TOGGLE': return { ...s, wishlist: s.wishlist.includes(a.productId) ? s.wishlist.filter(w => w !== a.productId) : [...s.wishlist, a.productId] }
    case 'ORDER_PLACE': return { ...s, orders: [a.order, ...s.orders], cart: [] }
    case 'ROUTINE_SET': return { ...s, routine: { am: a.am, pm: a.pm, savedAt: new Date().toISOString() } }
    case 'ROUTINE_LOG': { const d = today(); return { ...s, routineLog: { ...s.routineLog, [d]: { ...(s.routineLog[d] ?? {}), [a.slot]: new Date().toISOString() } } } }
    case 'CHECKIN': { const d = today(); return s.checkins.includes(d) ? s : { ...s, checkins: [...s.checkins, d] } }
    case 'MISSION_DONE': { const d = today(); const list = s.missionsDone[d] ?? []; return { ...s, missionsDone: { ...s.missionsDone, [d]: [...list, a.id] } } }
    case 'LESSON_DONE': return s.lessonsDone.includes(a.id) ? s : { ...s, lessonsDone: [...s.lessonsDone, a.id] }
    case 'REVIEW_ADD': return { ...s, reviews: [a.review, ...s.reviews] }
    case 'REFERRAL_ADD': return { ...s, referrals: [a.referral, ...s.referrals] }
    case 'REFERRAL_SET': return { ...s, referrals: s.referrals.map(r => r.id === a.id ? { ...r, status: a.status } : r) }
    case 'REDEEM': return { ...s, redemptions: [a.redemption, ...s.redemptions] }
    case 'REDEMPTION_SET': return { ...s, redemptions: s.redemptions.map(r => r.id === a.id ? { ...r, status: a.status, note: a.note ?? r.note } : r) }
    case 'SAVE_REWARD': return { ...s, savedRewards: s.savedRewards.includes(a.id) ? s.savedRewards.filter(x => x !== a.id) : [...s.savedRewards, a.id] }
    case 'ACHIEVE': return s.achievements[a.id] ? s : { ...s, achievements: { ...s.achievements, [a.id]: new Date().toISOString() } }
    case 'WEEKLY_CLAIM': return { ...s, weeklyBonusClaimed: [...s.weeklyBonusClaimed, a.key] }
    case 'PROMPT': return { ...s, prompts: { ...s.prompts, ...a.patch } }
    case 'ACTIVITY_ADD': return { ...s, userActivity: [a.item, ...s.userActivity].slice(0, 50) }
    case 'AUDIT': return { ...s, audit: [a.entry, ...s.audit].slice(0, 200) }
    case 'ADMIN': return { ...s, admin: { ...s.admin, ...a.patch } }
    case 'AFF_ADD': return { ...s, affiliates: [a.affiliate, ...s.affiliates] }
    case 'AFF_PATCH': return { ...s, affiliates: s.affiliates.map(x => x.id === a.id ? { ...x, ...a.patch } : x) }
    case 'AFF_SESSION': return { ...s, affiliateSession: a.id }
    case 'REF_VISIT': return { ...s, refVisit: a.visit }
    case 'PRIVILEGE': return { ...s, privileges: [a.privilege, ...(s.privileges ?? [])] }
    case 'APPROVE': {
      const r = s.redemptions.find(x => x.id === a.id); const rw = r && rewardById(r.rewardId); if (!r || !rw) return s
      const ledger = s.ledger.filter(e => !(e.type === 'pending' && e.source === 'reward-hold' && e.note.includes(rw.name)))
      if (a.approve) ledger.push({ id: uid(), ts: new Date().toISOString(), type: 'spend', source: 'reward', points: -r.points, note: `Redeemed · ${rw.name} (approved)`, leaderboardEligible: false })
      const stock = s.admin.rewardStock[rw.id]
      const admin = !a.approve && stock !== null && stock !== undefined ? { ...s.admin, rewardStock: { ...s.admin.rewardStock, [rw.id]: stock + 1 } } : s.admin
      return { ...s, ledger, admin, redemptions: s.redemptions.map(x => x.id === a.id ? { ...x, status: a.approve ? 'approved' : 'rejected', note: a.note ?? x.note } : x) }
    }
    case 'ORDER_STATUS': return { ...s, orders: s.orders.map(o => o.id === a.id ? { ...o, status: a.status } : o) }
    case 'STREAK_PROTECT': return s.member ? { ...s, checkins: s.checkins.includes(a.day) ? s.checkins : [...s.checkins, a.day], streakShields: a.useShield ? Math.max(0, s.streakShields - 1) : s.streakShields, member: { ...s.member, streakProtectionMonth: a.useShield ? s.member.streakProtectionMonth : a.month } } : s
    case 'SPIN': {
      const prize = SPIN_PRIZES.find(x => x.id === a.prizeId); const d = today(); if (!prize || s.spins[d] || !s.member) return s
      let next: State = { ...s, spins: { ...s.spins, [d]: prize.id } }
      const ts = new Date().toISOString()
      if (prize.kind === 'points') next = { ...next, ledger: [...next.ledger, { id: uid(), ts, type: 'earn', source: 'spin', points: prize.value, note: `Glow Spin · ${prize.label} points`, leaderboardEligible: true }] }
      if (prize.kind === 'shield') next = { ...next, streakShields: next.streakShields + 1 }
      if (prize.kind === 'express') next = { ...next, redemptions: [{ id: uid(), rewardId: 'express-delivery', ts, points: 0, status: 'approved', code: 'SPIN-' + uid().slice(0, 4).toUpperCase(), note: 'Won on Glow Spin' }, ...next.redemptions] }
      if (prize.kind === 'mini') next = { ...next, redemptions: [{ id: uid(), rewardId: 'mini-cleanser', ts, points: 0, status: 'approved', code: 'SPIN-' + uid().slice(0, 4).toUpperCase(), note: 'Won on Glow Spin' }, ...next.redemptions] }
      return next
    }
    case 'SEEN_ACHIEVEMENTS': return { ...s, seenAchievements: Array.from(new Set([...s.seenAchievements, ...a.ids])) }
    case 'RACE_PICK': { const d = today(); const ex = s.race.picks.find(p => p.roundId === a.pick.roundId); const used = s.race.entries[d] ?? 0; return { ...s, race: { picks: ex ? s.race.picks.map(p => p.roundId === a.pick.roundId ? { ...p, win: a.pick.win, podium: a.pick.podium } : p) : [a.pick, ...s.race.picks].slice(0, 100), entries: ex ? s.race.entries : { ...s.race.entries, [d]: used + 1 } } } }
    case 'RACE_SETTLE': {
      const pick = s.race.picks.find(p => p.roundId === a.roundId); if (!pick || pick.settled) return s
      const ledger = a.points > 0 ? [...s.ledger, { id: uid(), ts: new Date().toISOString(), type: 'earn' as const, source: 'race', points: a.points, note: `Glow Race ${a.roundId} · called ${BALL_NAME(pick.win)}${pick.podium && a.points >= (s.admin.race?.podium ?? 40) ? ' · exact podium' : ''}`, leaderboardEligible: true }] : s.ledger
      return { ...s, ledger, race: { ...s.race, picks: s.race.picks.map(p => p.roundId === a.roundId ? { ...p, settled: true, result: a.result, points: a.points } : p) } }
    }
    case 'SCAN_SAVE': return { ...s, scans: [a.scan, ...(s.scans ?? [])].slice(0, 26) }
    case 'GAME_RESULT': {
      const d = today(); const g = s.games ?? { best: {}, plays: {}, rewarded: {}, allTime: {} }
      return { ...s, games: {
        best: { ...g.best, [d]: { ...g.best[d], [a.game]: Math.max(g.best[d]?.[a.game] ?? 0, a.score) } },
        plays: { ...g.plays, [d]: { ...g.plays[d], [a.game]: (g.plays[d]?.[a.game] ?? 0) + 1 } },
        rewarded: { ...g.rewarded, [d]: Array.from(new Set([...(g.rewarded[d] ?? []), ...a.rewards])) },
        allTime: { ...g.allTime, [a.game]: Math.max(g.allTime[a.game] ?? 0, a.score) },
      } }
    }
    case 'RESET': return initialState()
    default: return s
  }
}

const BALL_NAME = (id: string) => ({ serum: 'Serum', cream: 'Cream', cleanser: 'Cleanser', essence: 'Essence' } as Record<string, string>)[id] ?? id
/* ---------- Derived selectors ---------- */
/** A tier with the admin's name and benefit copy applied over the defaults. */
export function tierView(s: State, t: typeof TIERS[number]) { const c = s.admin.tierContent?.[t.key]; return c ? { ...t, name: c.name || t.name, short: c.name || t.short, benefits: c.benefits?.length ? c.benefits : t.benefits } : t }
export const tiersView = (s: State) => TIERS.map(t => tierView(s, t))
export function derive(s: State) {
  const balance = s.ledger.filter(e => e.type !== 'pending').reduce((t, e) => t + e.points, 0)
  const earned = s.ledger.filter(e => e.points > 0 && e.type !== 'pending').reduce((t, e) => t + e.points, 0)
  const redeemed = s.ledger.filter(e => e.points < 0).reduce((t, e) => t - e.points, 0)
  const pending = s.ledger.filter(e => e.type === 'pending').reduce((t, e) => t + e.points, 0)
  const held = s.redemptions.filter(r => r.status === 'pending' && rewardById(r.rewardId)?.requiresApproval).reduce((t, r) => t + r.points, 0)
  const availableNow = balance - held
  const nextReward = REWARDS.filter(r => r.points > availableNow && r.points > 0).sort((a, b) => a.points - b.points)[0] ?? null
  const lifetime = earned
  const successfulReferrals = s.referrals.filter(r => r.status === 'rewarded').length
  const thresholds = s.admin.thresholds ?? DEFAULT_THRESHOLDS
  // Tier points come only from purchases and qualified referrals, so play and check-ins cannot buy a tier
  const tierPoints = s.ledger.filter(e => ['order', 'referral', 'referral-bonus'].includes(e.source) && e.type !== 'pending').reduce((t, e) => t + e.points, 0)
  const tier = tierView(s, tierFor(tierPoints, successfulReferrals, thresholds))
  const nx = nextTier(tierPoints, successfulReferrals, thresholds); const next = nx ? { ...nx, tier: tierView(s, nx.tier) } : null
  const privilegeMonth = (s.privileges ?? []).find(p => p.month === monthKey()) ?? null
  const pointsPerDollar = s.admin.pointsPerDollar ?? POINTS_PER_DOLLAR
  const nextMilestone = MILESTONES.find(m => m.points > lifetime) ?? null
  const cartCount = s.cart.reduce((t, c) => t + c.qty, 0)
  const cartSubtotal = s.cart.reduce((t, c) => t + (c.gift ? 0 : (productById(c.productId)?.price ?? 0) * c.qty), 0)
  const d = today()
  const missionsToday = s.missionsDone[d] ?? []
  const checkedInToday = s.checkins.includes(d)
  const streak = computeStreak(s.checkins)
  const routineCheckins = Object.values(s.routineLog).reduce((t, r) => t + (r.am ? 1 : 0) + (r.pm ? 1 : 0), 0)
  const wk = weekKey()
  const weekRoutines = Object.entries(s.routineLog).filter(([k]) => k >= wk).reduce((t, [, r]) => t + (r.am ? 1 : 0) + (r.pm ? 1 : 0), 0)
  const NON_ENGAGEMENT = ['order', 'welcome', 'referral', 'referral-bonus', 'weekly', 'monthly', 'adjust', 'milestone', 'bonus', 'profile', 'review']
  const engagementToday = s.ledger.filter(e => e.ts.slice(0, 10) === d && e.points > 0 && !NON_ENGAGEMENT.includes(e.source)).reduce((t, e) => t + e.points, 0)
  const engagementMonth = s.ledger.filter(e => e.ts.slice(0, 7) === d.slice(0, 7) && e.points > 0 && !NON_ENGAGEMENT.includes(e.source)).reduce((t, e) => t + e.points, 0)
  const weekly = leaderboardPoints(s, wk)
  const expiring = Math.min(balance, 1200)
  const spunToday = !!s.spins[d]
  const spinStreak = computeStreak(Object.keys(s.spins))
  const raceEntriesToday = s.race.entries[d] ?? 0
  const raceEntriesAllowed = (s.admin.race?.freeEntries ?? 3) + TIERS.findIndex(t => t.key === tier.key)
  const racePointsToday = s.ledger.filter(e => e.ts.slice(0, 10) === d && e.source === 'race').reduce((t, e) => t + e.points, 0)
  return { privilegeMonth, tierPoints, engagementMonth, raceEntriesToday, raceEntriesAllowed, racePointsToday, spunToday, spinStreak, successfulReferrals, thresholds, pointsPerDollar, nextReward, balance, earned, redeemed, pending, held, available: balance - held, lifetime, tier, next, nextMilestone, cartCount, cartSubtotal, missionsToday, checkedInToday, streak, routineCheckins, weekRoutines, engagementToday, weeklyPoints: weekly, expiring }
}
function computeStreak(checkins: string[]) {
  if (!checkins.length) return 0
  const set = new Set(checkins); let n = 0; const d = new Date()
  if (!set.has(today(d))) d.setDate(d.getDate() - 1)
  while (set.has(today(d))) { n++; d.setDate(d.getDate() - 1) }
  return n
}
function leaderboardPoints(s: State, weekStart: string) {
  const entries = s.ledger.filter(e => e.ts.slice(0, 10) >= weekStart && e.points > 0 && e.leaderboardEligible)
  const purchase = Math.min(LEADERBOARD_PURCHASE_CAP, entries.filter(e => e.source === 'order').reduce((t, e) => t + e.points, 0))
  const other = entries.filter(e => e.source !== 'order').reduce((t, e) => t + e.points, 0)
  return purchase + other
}
export function leaderboard(s: State, period: 'weekly' | 'monthly' | 'allTime') {
  const d = derive(s)
  const you = s.member ? { name: s.member.nickname || `${s.member.firstName} ${s.member.lastName[0] ?? ''}.`, initials: (s.member.firstName[0] + (s.member.lastName[0] ?? '')).toUpperCase(), points: period === 'weekly' ? (s.demoSeeded ? 6780 : d.weeklyPoints) : period === 'monthly' ? (s.demoSeeded ? 16400 : d.weeklyPoints) : d.lifetime, you: true } : null
  const rows = LEADERS.filter(l => !(s.demoSeeded && l.name === 'Amelia K.') || period === 'allTime').map(l => ({ name: l.name, initials: l.initials, points: l[period], you: false }))
  if (s.demoSeeded && period === 'allTime') { const idx = rows.findIndex(r => r.name === 'Amelia K.'); if (idx >= 0) rows[idx] = { ...rows[idx], you: true } }
  else if (you) rows.push(you)
  rows.sort((a, b) => b.points - a.points)
  const youIdx = rows.findIndex(r => r.you)
  const gapToTop10 = youIdx > 9 ? rows[9].points - rows[youIdx].points + 10 : 0
  return { rows, youIdx, gapToTop10 }
}

/* ---------- Context ---------- */
interface Ctx { state: State; d: ReturnType<typeof derive>; dispatch: React.Dispatch<Action>; actions: ReturnType<typeof makeActions>; toast: (msg: string, opts?: { icon?: string; copper?: boolean }) => void; toasts: Toast[] }
interface Toast { id: string; msg: string; icon?: string; copper?: boolean }
const StoreCtx = createContext<Ctx | null>(null)

function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) { const p = JSON.parse(raw); if (p && p.version === 1) return { ...initialState(), ...p, race: p.race ?? { picks: [], entries: {} }, games: p.games ?? { best: {}, plays: {}, rewarded: {}, allTime: {} }, scans: p.scans ?? [], affiliates: p.affiliates ?? seedAffiliates(), affiliateSession: p.affiliateSession ?? null, refVisit: p.refVisit ?? null, privileges: p.privileges ?? [], admin: { ...defaultAdmin(), ...(p.admin ?? {}), race: { ...defaultAdmin().race, ...(p.admin?.race ?? {}) } } } } } catch {}
  return initialState()
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const [toasts, setToasts] = React.useState<Toast[]>([])
  const toast = React.useCallback((msg: string, opts?: { icon?: string; copper?: boolean }) => {
    const id = uid(); setToasts(t => [...t, { id, msg, ...opts }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200)
  }, [])
  const d = useMemo(() => derive(state), [state])
  const skip = useRef(true)
  useEffect(() => { if (skip.current) { skip.current = false; return } try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} }, [state])
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY && e.newValue) { try { dispatch({ type: 'HYDRATE', state: JSON.parse(e.newValue) }) } catch {} } }
    window.addEventListener('storage', onStorage); return () => window.removeEventListener('storage', onStorage)
  }, [])
  const actions = useMemo(() => makeActions(dispatch, () => stateRef.current, toast), [toast])
  const stateRef = useRef(state); stateRef.current = state
  // Achievement engine
  useEffect(() => { checkAchievements(state, d, dispatch, toast) }, [state.ledger.length, state.routineLog, state.checkins.length, state.reviews.length, state.referrals, state.lessonsDone.length, state.orders.length, state.redemptions.length, state.routine.savedAt, state.spins])
  return <StoreCtx.Provider value={{ state, d, dispatch, actions, toast, toasts }}>{children}</StoreCtx.Provider>
}
export const useStore = () => { const c = useContext(StoreCtx); if (!c) throw new Error('StoreProvider missing'); return c }

/* ---------- Action helpers (business rules live here) ---------- */
function makeActions(dispatch: React.Dispatch<Action>, get: () => State, toast: Ctx['toast']) {
  const activity = (type: string, text: string, icon: string) => dispatch({ type: 'ACTIVITY_ADD', item: { id: uid(), type, text, ts: new Date().toISOString(), icon } })
  const audit = (actor: string, action: string, detail: string) => dispatch({ type: 'AUDIT', entry: { id: uid(), ts: new Date().toISOString(), actor, action, detail } })
  const missionPts = (id: string) => get().admin.missionPoints[id] ?? MISSIONS.find(m => m.id === id)?.points ?? 0
  const earnCapped = (source: string, points: number, note: string) => {
    const d = derive(get()); const room = Math.max(0, Math.min(DAILY_ENGAGEMENT_CAP - d.engagementToday, MONTHLY_ENGAGEMENT_CAP - d.engagementMonth)); const p = Math.min(points, room)
    if (p <= 0) { toast(d.engagementMonth >= MONTHLY_ENGAGEMENT_CAP ? 'Monthly engagement limit reached. Points resume next month.' : 'Daily engagement limit reached. Points resume tomorrow.'); return 0 }
    dispatch({ type: 'EARN', source, points: p, note }); return p
  }
  return {
    signInDemo() { dispatch({ type: 'SIGN_IN_DEMO' }); toast('Welcome back, Amelia', { icon: 'sparkle', copper: true }) },
    signOut() { dispatch({ type: 'SIGN_OUT' }) },
    join(m: JoinInput) { dispatch({ type: 'JOIN', member: m }); audit('system', 'member.join', `${m.firstName} joined Glow Club (+${WELCOME_POINTS} welcome points)`) },
    updateMember(patch: Partial<Member>) { dispatch({ type: 'UPDATE_MEMBER', patch }) },
    addToCart(productId: string, qty = 1, gift = false) { dispatch({ type: 'CART_ADD', productId, qty, gift }); if (!gift) toast(`${productById(productId)?.name} added to bag`, { icon: 'bag' }) },
    setQty(productId: string, qty: number) { if (qty <= 0) dispatch({ type: 'CART_REMOVE', productId }); else dispatch({ type: 'CART_SET', productId, qty }) },
    removeFromCart(productId: string) { dispatch({ type: 'CART_REMOVE', productId }) },
    toggleWish(productId: string) { const s = get(); dispatch({ type: 'WISH_TOGGLE', productId }); toast(s.wishlist.includes(productId) ? 'Removed from saved items' : 'Saved to wishlist', { icon: 'heart' }) },
    placeOrder(opts: { voucher?: Redemption; express?: boolean; address: string; referralCode?: string; creditPoints?: number }) {
      const s = get(); const d = derive(s); const items = s.cart.map(c => ({ productId: c.productId, qty: c.qty, price: c.gift ? 0 : (productById(c.productId)?.price ?? 0), gift: c.gift }))
      const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0)
      const friend = !!(s.member && !s.orders.length && opts.referralCode && /-GLOW$/i.test(opts.referralCode.trim()) && opts.referralCode.trim().toUpperCase() !== s.member.referralCode)
      const vr = opts.voucher ? rewardById(opts.voucher.rewardId) : null
      const discount = (vr && subtotal >= (vr.minSpend ?? 0) ? (vr.voucherValue ?? 0) : 0) + (friend ? Math.round(subtotal * (s.admin.friendDiscount ?? FRIEND_DISCOUNT) / 100) : 0)
      const shipping = opts.express ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD || d.tier.key === 'luminous' || d.tier.key === 'ambassador' ? 0 : SHIPPING_FEE
      // wallet credit: Glow Points spent as money off, capped at a share of the basket and at the balance
      const afterDiscount = Math.max(0, subtotal - discount)
      const maxCreditPts = s.member ? Math.min(d.available, Math.floor((afterDiscount * (s.admin.creditCapPercent ?? 50) / 100) / POINT_VALUE_SGD)) : 0
      const creditPoints = Math.max(0, Math.min(Math.floor((opts.creditPoints ?? 0) / 200) * 200, Math.floor(maxCreditPts / 200) * 200))
      const creditValue = Math.round(creditPoints * POINT_VALUE_SGD * 100) / 100
      const paidForGoods = Math.max(0, afterDiscount - creditValue)
      const total = Math.max(0, paidForGoods + shipping)
      const mult = s.member ? d.tier.multiplier : 0
      const privilegeOpen = !!(s.member && s.admin.privilege?.enabled && !d.privilegeMonth && subtotal > 0)
      // points are earned on what was actually paid for goods, never on discounts or wallet credit
      const pointsEarned = Math.round(paidForGoods * (s.admin.pointsPerDollar ?? POINTS_PER_DOLLAR) * mult)
      const order: Order = { id: 'KS-' + Math.floor(1700 + Math.random() * 8000), ts: new Date().toISOString(), items, subtotal, discount, shipping, total, status: 'processing', pointsEarned, voucherUsed: opts.voucher?.id, express: opts.express, address: opts.address, pointsAt: mult, creditPoints, creditValue }
      dispatch({ type: 'ORDER_PLACE', order })
      if (creditPoints > 0) dispatch({ type: 'SPEND', source: 'credit', points: creditPoints, note: `Wallet credit · Order ${order.id} · S$${creditValue.toFixed(2)} off` })
      if (privilegeOpen) { dispatch({ type: 'PRIVILEGE', privilege: { month: monthKey(), orderId: order.id, title: s.admin.privilege.title, code: 'RP-' + uid().slice(0, 5).toUpperCase(), ts: order.ts } }); toast(`Ritual & Privilege unlocked · ${s.admin.privilege.title}`, { icon: 'crown', copper: true }) }
      // Creator Collective: credit the creator whose link brought this visitor, within 30 days
      const rv = s.refVisit; const creator = rv && Date.now() - new Date(rv.ts).getTime() < 30 * 864e5 ? s.affiliates.find(x => x.code === rv.code && x.status === 'approved') : undefined
      if (creator && paidForGoods > 0 && creator.email !== s.member?.email) { const sale: AffiliateSale = { id: 'AS-' + uid().slice(0, 6), ts: order.ts, orderId: order.id, amount: Math.round(paidForGoods * 100) / 100, commission: Math.round(paidForGoods * creator.rate) / 100, status: 'pending' }; dispatch({ type: 'AFF_PATCH', id: creator.id, patch: { sales: [sale, ...creator.sales] } }); dispatch({ type: 'REF_VISIT', visit: null }) }
      if (opts.voucher) dispatch({ type: 'REDEMPTION_SET', id: opts.voucher.id, status: 'used' })
      if (s.member) {
        if (pointsEarned > 0) dispatch({ type: 'EARN', source: 'order', points: pointsEarned, note: `Order ${order.id}`, leaderboardEligible: true })
        if (!s.orders.length && (s.admin.firstPurchaseBonus ?? FIRST_PURCHASE_BONUS) > 0) { dispatch({ type: 'EARN', source: 'bonus', points: s.admin.firstPurchaseBonus ?? FIRST_PURCHASE_BONUS, note: 'First purchase bonus', leaderboardEligible: false }); toast(`First purchase bonus · +${(s.admin.firstPurchaseBonus ?? FIRST_PURCHASE_BONUS).toLocaleString()} pts`, { icon: 'sparkle', copper: true }) }
        if (friend) toast(`Refer & Glow · ${s.admin.friendDiscount ?? FRIEND_DISCOUNT}% friend discount applied`, { icon: 'users' })
        if (items.some(i => i.gift)) dispatch({ type: 'UPDATE_MEMBER', patch: { oneForOneUsed: true } })
        const names = items.filter(i => !i.gift).map(i => productById(i.productId)?.name).filter(Boolean)
        activity('order', `You checked out ${names[0]}${names.length > 1 ? ` +${names.length - 1}` : ''}`, 'bag')
        // referral completion simulation: a pending referral completes on the referred friend's order, not ours; nothing here
      }
      audit('system', 'order.placed', `${order.id} · ${money(total)} · ${pointsEarned} pts`)
      return order
    },
    saveRoutine(am: string[], pm: string[]) { const first = !get().routine.savedAt; dispatch({ type: 'ROUTINE_SET', am, pm }); if (get().member) { dispatch({ type: 'MISSION_DONE', id: 'save-routine' }); if (first) dispatch({ type: 'ACHIEVE', id: 'routine-builder' }) } toast('Routine saved', { icon: 'check' }) },
    logRoutine(slot: 'am' | 'pm') {
      const s = get(); if (!s.member) { toast('Join Glow Club to earn routine points'); return }
      if (s.routineLog[today()]?.[slot]) { toast(`${slot.toUpperCase()} routine already logged today`); return }
      dispatch({ type: 'ROUTINE_LOG', slot }); dispatch({ type: 'MISSION_DONE', id: slot })
      const p = earnCapped('routine', missionPts(slot), `${slot.toUpperCase()} routine completed`)
      if (p) toast(`${slot.toUpperCase()} routine complete · +${p} pts`, { icon: slot === 'am' ? 'sun' : 'moon', copper: true })
      if (slot === 'am' && new Date().getHours() < 8) dispatch({ type: 'ACHIEVE', id: 'early-bird' })
    },
    checkIn() {
      const s = get(); if (!s.member) { toast('Join Glow Club to start your streak'); return 0 }
      if (s.checkins.includes(today())) { toast('Already claimed today. See you tomorrow.'); return 0 }
      const streakBefore = computeStreak(s.checkins); const day = Math.min(7, streakBefore + 1)
      const bonus = STREAK_BONUS[day] ?? 0; const base = missionPts('checkin')
      dispatch({ type: 'CHECKIN' }); dispatch({ type: 'MISSION_DONE', id: 'checkin' })
      dispatch({ type: 'EARN', source: 'checkin', points: base + bonus, note: `Daily check-in · day ${streakBefore + 1}${bonus ? ` · streak bonus +${bonus}` : ''}` })
      toast(`Checked in · +${base + bonus} pts`, { icon: 'flame', copper: true })
      const newStreak = streakBefore + 1
      if (newStreak === 7) activity('streak', 'You completed a 7-day streak', 'flame')
      if (newStreak === 30) activity('streak', 'You completed a 30-day streak', 'flame')
      return base + bonus
    },
    useStreakProtection() {
      const s = get(); if (!s.member) return false
      const mk = monthKey(); const y = today(daysAgo(1)); if (s.checkins.includes(y)) { toast('Your streak is intact'); return false }
      if (s.streakShields > 0) { dispatch({ type: 'STREAK_PROTECT', month: mk, day: y, useShield: true }); toast('Streak shield used. Your streak continues.', { icon: 'shield', copper: true }); return true }
      if (s.member.streakProtectionMonth === mk) { toast('Streak protection already used this month'); return false }
      dispatch({ type: 'STREAK_PROTECT', month: mk, day: y })
      toast('Streak protected. No pressure, just consistency.', { icon: 'shield' }); return true
    },
    completeLesson(id: string, correct: boolean) {
      const s = get(); if (!s.member) { toast('Join Glow Club to earn from lessons'); return }
      if (s.lessonsDone.includes(id)) { toast('Lesson already completed'); return }
      if (!correct) { toast('Not quite. Re-read and try again.'); return }
      dispatch({ type: 'LESSON_DONE', id })
      const doneToday = (s.missionsDone[today()] ?? []).filter(m => m === 'learn').length
      dispatch({ type: 'MISSION_DONE', id: 'learn' }); dispatch({ type: 'MISSION_DONE', id: 'learn:' + id })
      if (doneToday >= 1) { toast('Lesson complete. Points for lessons resume tomorrow.', { icon: 'book' }); return }
      const p = earnCapped('learn', missionPts('learn'), `Lesson · ${LESSONS.find(l => l.id === id)?.title}`)
      if (p) toast(`Lesson complete · +${p} pts`, { icon: 'book', copper: true })
    },
    addReview(productId: string, rating: number, text: string) {
      const s = get(); if (!s.member) { toast('Sign in to review'); return }
      const order = s.orders.find(o => o.items.some(i => i.productId === productId))
      const verified = !!order
      if (s.reviews.some(r => r.productId === productId)) { toast('You have already reviewed this product'); return }
      dispatch({ type: 'REVIEW_ADD', review: { id: uid(), productId, rating, text, ts: new Date().toISOString(), verified, orderId: order?.id } })
      if (verified) { dispatch({ type: 'MISSION_DONE', id: 'review' }); dispatch({ type: 'EARN', source: 'review', points: missionPts('review'), note: `Verified review · ${productById(productId)?.name}` }); toast(`Thank you · +${missionPts('review')} pts`, { icon: 'star', copper: true }) }
      else toast('Review submitted. Points apply to verified purchases only.', { icon: 'star' })
    },
    refer(name: string, email: string) {
      const s = get(); if (!s.member) return
      if (s.referrals.length >= (s.admin.referralLimit ?? 20)) { toast('Referral limit reached for this period'); return }
      if (email.trim().toLowerCase() === s.member.email.toLowerCase()) { toast('You cannot refer yourself'); return }
      dispatch({ type: 'REFERRAL_ADD', referral: { id: uid(), name, email, ts: new Date().toISOString(), status: 'invited' } })
      dispatch({ type: 'MISSION_DONE', id: 'refer-invite' })
      toast(`Invitation sent to ${name}. Points arrive once their first order qualifies.`, { icon: 'users' })
    },
    advanceReferral(id: string) {
      const s = get(); const r = s.referrals.find(x => x.id === id); if (!r || !s.member) return
      const order = REFERRAL_STATES.map(x => x.key); const i = order.indexOf(r.status); if (i < 0 || i >= order.length - 1) return
      const next = order[i + 1]
      dispatch({ type: 'REFERRAL_SET', id, status: next })
      if (next !== 'rewarded') { toast(`${r.name} · ${REFERRAL_STATES[i + 1].label}`); return }
      const count = s.referrals.filter(x => x.status === 'rewarded').length + 1
      const reward = s.admin.referralReward ?? REFERRAL_REWARD
      dispatch({ type: 'EARN', source: 'referral', points: reward, note: `Refer & Glow · ${r.name} qualified` })
      const ms = REFERRAL_MILESTONES.find(m => m.count === count)
      if (ms?.bonus) dispatch({ type: 'EARN', source: 'referral-bonus', points: ms.bonus, note: `${ms.label} · ${count} friends bonus`, leaderboardEligible: false })
      if (ms?.badge) dispatch({ type: 'ACHIEVE', id: ms.badge })
      const ord = count === 1 ? '1st' : count === 2 ? '2nd' : count === 3 ? '3rd' : `${count}th`
      activity('referral', `You welcomed your ${ord} friend to Kessora`, 'users')
      toast(`${r.name} qualified · +${reward.toLocaleString()} pts${ms?.bonus ? ` · ${ms.label} bonus +${ms.bonus.toLocaleString()}` : ''}`, { icon: 'users', copper: true })
      audit('system', 'referral.rewarded', `${s.member.firstName} · ${r.name} · ${reward} pts${ms ? ' · ' + ms.label : ''}`)
    },
    simulateReferralOrder(id: string) { this.advanceReferral(id) },
    completeSkinProfile(profile: Member['skinProfile']) {
      const s = get(); if (!s.member) return
      const first = !s.member.skinProfile
      dispatch({ type: 'UPDATE_MEMBER', patch: { skinProfile: profile } })
      if (first) { dispatch({ type: 'MISSION_DONE', id: 'skin-profile' }); dispatch({ type: 'EARN', source: 'profile', points: missionPts('skin-profile'), note: 'Skin profile completed' }); dispatch({ type: 'ACHIEVE', id: 'skin-profile' }); toast(`Skin profile saved · +${missionPts('skin-profile')} pts`, { icon: 'face', copper: true }) } else toast('Skin profile updated')
    },
    storeVisit() {
      const s = get(); if (!s.member || s.member.storeVisited) { toast('Store visit already recorded'); return }
      dispatch({ type: 'UPDATE_MEMBER', patch: { storeVisited: true } }); dispatch({ type: 'EARN', source: 'visit', points: missionPts('visit'), note: 'Store visit' }); dispatch({ type: 'ACHIEVE', id: 'store-visit' })
      toast(`Welcome in store · +${missionPts('visit')} pts`, { icon: 'store', copper: true })
    },
    claimWeekly(challengeId: string) {
      const s = get(); const ch = WEEKLY_CHALLENGES.find(c => c.id === challengeId)!; const key = `${challengeId}:${ch.period === 'monthly' ? monthKey() : weekKey()}`; if (s.weeklyBonusClaimed.includes(key)) return
      dispatch({ type: 'WEEKLY_CLAIM', key })
      dispatch({ type: 'EARN', source: ch.period, points: ch.bonus, note: `${ch.period === 'monthly' ? 'Monthly' : 'Weekly'} challenge · ${ch.title}` }); if (ch.badge) dispatch({ type: 'ACHIEVE', id: ch.badge })
      activity('earn', `You completed ${ch.title}`, 'shield'); toast(`Challenge complete · +${ch.bonus} pts`, { icon: 'sparkle', copper: true })
    },
    redeem(rewardId: string) {
      const s = get(); const d = derive(s); const r = rewardById(rewardId); if (!r || !s.member) { toast('Join Glow Club to redeem rewards'); return null }
      const stock = s.admin.rewardStock[r.id]; if (stock !== null && stock !== undefined && stock <= 0) { toast('This reward is currently out of stock'); return null }
      if (r.minTier && TIERS.findIndex(t => t.key === d.tier.key) < TIERS.findIndex(t => t.key === r.minTier)) { toast(`Available from ${TIERS.find(t => t.key === r.minTier)?.name}`); return null }
      if (r.limit) { const since = Date.now() - r.limit.days * 864e5; const used = s.redemptions.filter(x => x.rewardId === r.id && x.status !== 'rejected' && new Date(x.ts).getTime() > since).length; if (used >= r.limit.count) { toast(`Limit reached: ${r.limit.count} every ${r.limit.days} days for this reward`); return null } }
      if (r.requiresApproval) { const ageDays = (Date.now() - new Date(s.member.joinedAt).getTime()) / 864e5; const need = r.id === 'japan' ? 365 : 30; if (ageDays < need) { toast(`Available once your membership is ${need} days old`); return null } }
      if (d.available < r.points) { toast(`You need ${(r.points - d.available).toLocaleString()} more points`); return null }
      const code = (r.id.slice(0, 3).toUpperCase() + '-' + uid().slice(0, 4).toUpperCase())
      const red: Redemption = { id: uid(), rewardId, ts: new Date().toISOString(), points: r.points, status: r.requiresApproval ? 'pending' : 'approved', code }
      dispatch({ type: 'REDEEM', redemption: red })
      if (r.requiresApproval) { dispatch({ type: 'LEDGER', entry: { id: uid(), ts: new Date().toISOString(), type: 'pending', source: 'reward-hold', points: -r.points, note: `Held for approval · ${r.name}`, leaderboardEligible: false } }); toast(`Request submitted. ${r.points.toLocaleString()} points held pending approval.`, { icon: 'clock' }) }
      else { dispatch({ type: 'SPEND', source: 'reward', points: r.points, note: `Redeemed · ${r.name}` }); toast(`${r.name} redeemed`, { icon: 'gift', copper: true }) }
      if (stock !== null && stock !== undefined) dispatch({ type: 'ADMIN', patch: { rewardStock: { ...s.admin.rewardStock, [r.id]: stock - 1 } } })
      activity('redeem', `You redeemed ${r.name}`, r.id === 'japan' ? 'plane' : r.id === 'coffee' ? 'coffee' : 'gift')
      audit('member', 'reward.redeem', `${s.member.firstName} · ${r.name} · ${r.points} pts${r.requiresApproval ? ' · pending approval' : ''}`)
      return red
    },
    saveReward(id: string) { dispatch({ type: 'SAVE_REWARD', id }) },
    useRedemption(id: string) { dispatch({ type: 'REDEMPTION_SET', id, status: 'used' }) },
    spin(): string | null {
      const s = get(); if (!s.member) { toast('Join Glow Club to spin'); return null }
      if (s.spins[today()]) { toast('You have already spun today. Come back tomorrow.'); return null }
      const total = SPIN_PRIZES.reduce((t, p) => t + p.weight, 0); let r = Math.random() * total
      const prize = SPIN_PRIZES.find(p => { r -= p.weight; return r <= 0 }) ?? SPIN_PRIZES[0]
      return prize.id
    },
    applySpin(prizeId: string) {
      const s = get(); if (!s.member || s.spins[today()]) return
      dispatch({ type: 'SPIN', prizeId }); dispatch({ type: 'ACHIEVE', id: 'first-spin' })
      const prize = SPIN_PRIZES.find(x => x.id === prizeId)!
      audit('system', 'spin.prize', `${s.member.firstName} · ${prize.label} ${prize.sub}`)
      if (prize.kind !== 'points') activity('earn', `You won ${prize.sub.toLowerCase()} on Glow Spin`, prize.icon)
    },
    markAchievementsSeen(ids: string[]) { dispatch({ type: 'SEEN_ACHIEVEMENTS', ids }) },
    racePick(roundId: string, roundIndex: number, win: string, podium?: string[]) {
      const s = get(); const d = derive(s); if (!s.member) { toast('Join Glow Club to call the race'); return false }
      const existing = s.race.picks.find(p => p.roundId === roundId)
      if (!existing && d.raceEntriesToday >= d.raceEntriesAllowed) { toast(`You have used today's ${d.raceEntriesAllowed} free calls. More tomorrow.`); return false }
      dispatch({ type: 'RACE_PICK', pick: { roundId, roundIndex, win, podium, ts: new Date().toISOString() } })
      toast(existing ? `Call changed to ${BALL_NAME(win)}` : `You called ${BALL_NAME(win)}${podium ? ' and a podium' : ''}`, { icon: 'flame' })
      return true
    },
    raceSettle(roundId: string, result: string[]) {
      const s = get(); const pick = s.race.picks.find(p => p.roundId === roundId); if (!pick || pick.settled || !s.member) return
      const cfg = s.admin.race ?? { win: 10, podium: 40, dailyCap: 50 }
      let pts = 0; if (pick.win === result[0]) pts += cfg.win; if (pick.podium && pick.podium.join() === result.slice(0, 3).join()) pts += cfg.podium
      const d = derive(s); pts = Math.max(0, Math.min(pts, cfg.dailyCap - d.racePointsToday))
      dispatch({ type: 'RACE_SETTLE', roundId, result, points: pts })
      const watched = s.race.picks.length; if (watched >= 10) dispatch({ type: 'ACHIEVE', id: 'race-10' })
      if (pts > 0) { dispatch({ type: 'ACHIEVE', id: 'race-first' }); if (pick.podium && pick.podium.join() === result.slice(0, 3).join()) { dispatch({ type: 'ACHIEVE', id: 'race-podium' }); activity('earn', 'called an exact Glow Race podium', 'crown') } else activity('earn', `called the Glow Race winner`, 'flame'); toast(`${BALL_NAME(result[0])} wins · +${pts} pts`, { icon: 'flame', copper: true }) }
      else toast(`${BALL_NAME(result[0])} wins. Better luck next race.`, { icon: 'flame' })
      audit('system', 'race.settle', `${roundId} · ${result[0]} · ${s.member.firstName} +${pts}`)
    },
    /* Wallet: Glow Points buy power-ups in the game */
    buyPowerUp(id: PowerUpId) {
      const s = get(); const d = derive(s); const pu = POWERUPS[id]
      if (!s.member) { toast('Join Glow Club to use power-ups'); return false }
      if (d.available < pu.cost) { toast(`You need ${(pu.cost - d.available).toLocaleString()} more points for ${pu.name}`); return false }
      dispatch({ type: 'SPEND', source: 'powerup', points: pu.cost, note: `Power-up · ${pu.name} · Beauty Crush` }); return true
    },
    /* Creator Collective */
    affiliateApply(f: { name: string; email: string; platform: string; handle: string; audience: string; why: string }) {
      const s = get(); const existing = s.affiliates.find(x => x.email.toLowerCase() === f.email.trim().toLowerCase())
      if (existing) { dispatch({ type: 'AFF_SESSION', id: existing.id }); toast('You have already applied. Opening your portal.'); return existing }
      const base = (f.name.trim().split(/\s+/)[0] || 'KESSORA').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'KESSORA'
      let code = base + '10'; let i = 1; while (s.affiliates.some(x => x.code === code)) code = base + (10 + i++)
      const affiliate: Affiliate = { id: 'af-' + uid().slice(0, 6), ...f, email: f.email.trim(), code, status: 'pending', appliedAt: new Date().toISOString(), rate: s.admin.affiliateRate ?? 10, clicks: 0, sales: [], payouts: [] }
      dispatch({ type: 'AFF_ADD', affiliate }); dispatch({ type: 'AFF_SESSION', id: affiliate.id }); audit('creator', 'affiliate.apply', `${affiliate.name} · ${affiliate.platform} ${affiliate.handle}`); return affiliate
    },
    affiliateSignIn(email: string) { const a = get().affiliates.find(x => x.email.toLowerCase() === email.trim().toLowerCase()); if (!a) return false; dispatch({ type: 'AFF_SESSION', id: a.id }); return true },
    affiliateSignOut() { dispatch({ type: 'AFF_SESSION', id: null }) },
    /** Called when a visitor arrives through a creator link (?ref=CODE). Counts one click per visit. */
    affiliateVisit(code: string) {
      const s = get(); const c = code.trim().toUpperCase(); const a = s.affiliates.find(x => x.code === c && x.status === 'approved'); if (!a) return
      if (s.refVisit?.code === c && Date.now() - new Date(s.refVisit.ts).getTime() < 30 * 60 * 1000) return
      dispatch({ type: 'AFF_PATCH', id: a.id, patch: { clicks: a.clicks + 1 } }); dispatch({ type: 'REF_VISIT', visit: { code: c, ts: new Date().toISOString() } })
    },
    affiliateDecide(id: string, approve: boolean) { const a = get().affiliates.find(x => x.id === id); if (!a) return; dispatch({ type: 'AFF_PATCH', id, patch: { status: approve ? 'approved' : 'rejected', approvedAt: approve ? new Date().toISOString() : undefined } }); audit('admin', approve ? 'affiliate.approve' : 'affiliate.reject', `${a.name} · ${a.code}`); toast(`${a.name} ${approve ? 'approved' : 'declined'}`) },
    affiliateConfirmSales(id: string) { const a = get().affiliates.find(x => x.id === id); if (!a) return; dispatch({ type: 'AFF_PATCH', id, patch: { sales: a.sales.map(x => x.status === 'pending' ? { ...x, status: 'approved' as const } : x) } }); audit('admin', 'affiliate.sales.confirm', a.name) },
    affiliatePayout(id: string) {
      const a = get().affiliates.find(x => x.id === id); if (!a) return; const due = Math.round(a.sales.filter(x => x.status === 'approved').reduce((t, x) => t + x.commission, 0) * 100) / 100
      if (due <= 0) { toast('Nothing approved to pay out yet'); return }
      dispatch({ type: 'AFF_PATCH', id, patch: { sales: a.sales.map(x => x.status === 'approved' ? { ...x, status: 'paid' as const } : x), payouts: [{ id: 'AP-' + uid().slice(0, 5), ts: new Date().toISOString(), amount: due, status: 'paid', method: 'PayNow' }, ...a.payouts] } })
      audit('admin', 'affiliate.payout', `${a.name} · S$${due.toFixed(2)}`); toast(`Payout recorded · S$${due.toFixed(2)} to ${a.name}`)
    },
    /* Skin Scan: scores are kept, the photo is not. Points once a week. */
    saveScan(scores: Record<string, number>, overall: number) {
      const s = get(); if (!s.member) return null
      const wk = weekKey(); const paid = s.ledger.some(e => e.source === 'scan' && e.ts.slice(0, 10) >= wk)
      const points = paid ? 0 : earnCapped('scan', 10, 'Skin Scan · weekly check-in')
      dispatch({ type: 'SCAN_SAVE', scan: { ts: new Date().toISOString(), overall, scores } })
      dispatch({ type: 'ACHIEVE', id: 'first-scan' }); if ((s.scans?.length ?? 0) + 1 >= 4) dispatch({ type: 'ACHIEVE', id: 'scan-4' })
      return { points }
    },
    /* Daily games: free to play, best score of the day counts, points once per game per day */
    gameFinish(game: GameId, score: number, meta: { depth?: number; catches?: number; chain?: number } = {}) {
      const s = get(); const d0 = today(); const cfg = GAMES[game]; const g = s.games ?? { best: {}, plays: {}, rewarded: {}, allTime: {} }
      const prevBest = g.best[d0]?.[game] ?? 0; const best = Math.max(prevBest, score)
      const already = g.rewarded[d0] ?? []; const rewards: string[] = []; let points = 0
      if (s.member) {
        if (!already.includes(`${game}:play`)) { points += earnCapped('game', cfg.playPts, `${cfg.name} · daily play`); rewards.push(`${game}:play`) }
        if (score >= cfg.target && !already.includes(`${game}:target`)) { points += earnCapped('game', cfg.targetPts, `${cfg.name} · daily target reached`); rewards.push(`${game}:target`) }
      }
      dispatch({ type: 'GAME_RESULT', game, score, rewards })
      const you = s.member ? { name: s.member.nickname || `${s.member.firstName} ${s.member.lastName[0] ?? ''}.`, initials: (s.member.firstName[0] + (s.member.lastName[0] ?? '')).toUpperCase(), score: best } : { name: 'You', initials: 'YO', score: best }
      const board = dailyBoard(game, d0, you, s.demoSeeded ? 'Amelia K.' : undefined); const rank = board.find(r => r.you)?.rank ?? null
      if (s.member) {
        dispatch({ type: 'ACHIEVE', id: game === 'dive' ? 'dive-first' : 'crush-first' })
        if (game === 'dive' && (meta.depth ?? 0) >= 300) dispatch({ type: 'ACHIEVE', id: 'dive-deep' })
        if (game === 'dive' && (meta.catches ?? 0) >= 10) dispatch({ type: 'ACHIEVE', id: 'dive-full' })
        if (game === 'crush' && (meta.chain ?? 0) >= 4) dispatch({ type: 'ACHIEVE', id: 'crush-combo' })
        if (score >= cfg.target) dispatch({ type: 'ACHIEVE', id: 'target-hit' })
        const other: GameId = game === 'dive' ? 'crush' : 'dive'; if ((g.plays[d0]?.[other] ?? 0) > 0) dispatch({ type: 'ACHIEVE', id: 'daily-double' })
        if (rank && rank <= 3) { dispatch({ type: 'ACHIEVE', id: 'board-top3' }); if (prevBest < score) activity('earn', `reached #${rank} on the ${cfg.name} daily board`, 'crown') }
        if (rank === 1) dispatch({ type: 'ACHIEVE', id: 'board-first' })
        audit('system', 'game.finish', `${cfg.name} · ${s.member.firstName} · ${score} · rank ${rank ?? '-'} · +${points}`)
      }
      return { points, rank, best, isBest: score >= best && score > prevBest, board }
    },
    prompt(patch: Partial<State['prompts']>) { dispatch({ type: 'PROMPT', patch }) },
    /* Admin */
    adminApprove(id: string, approve: boolean, note?: string) {
      const s = get(); const r = s.redemptions.find(x => x.id === id); if (!r) return; const rw = rewardById(r.rewardId)!
      dispatch({ type: 'APPROVE', id, approve, note })
      audit('admin', approve ? 'reward.approve' : 'reward.reject', `${rw.name} · ${r.points} pts${note ? ' · ' + note : ''}`)
      toast(approve ? `${rw.name} approved · ${r.points.toLocaleString()} pts deducted` : `${rw.name} rejected · points released`)
    },
    adminAdjust(points: number, reason: string) {
      dispatch({ type: 'LEDGER', entry: { id: uid(), ts: new Date().toISOString(), type: 'adjust', source: 'adjust', points, note: `Adjustment · ${reason}`, leaderboardEligible: false } })
      audit('admin', 'points.adjust', `${points > 0 ? '+' : ''}${points} pts · ${reason}`)
    },
    adminSet(patch: Partial<AdminSettings>, detail: string) { dispatch({ type: 'ADMIN', patch }); audit('admin', 'settings.update', detail) },
    adminOrderStatus(id: string, status: Order['status']) { dispatch({ type: 'ORDER_STATUS', id, status }); audit('admin', 'order.status', `${id} → ${status}`) },
    reset() { dispatch({ type: 'RESET' }); try { localStorage.removeItem(KEY) } catch {} },
    audit,
  }
}
const money = (n: number) => `S$${n}`

/* ---------- Achievement engine ---------- */
function checkAchievements(s: State, d: ReturnType<typeof derive>, dispatch: React.Dispatch<Action>, toast: Ctx['toast']) {
  if (!s.member) return
  const unlock = (id: string) => { if (!s.achievements[id]) { dispatch({ type: 'ACHIEVE', id }); const a = ACHIEVEMENTS.find(x => x.id === id); if (a) toast(`Badge unlocked · ${a.name}`, { icon: 'medal', copper: true }) } }
  if (d.lifetime >= 2500) unlock('first-glow'); if (d.lifetime >= 5000) unlock('glow-getter'); if (d.lifetime >= 10000) unlock('spa-retreat'); if (d.lifetime >= 20000) unlock('weekend-ready'); if (d.lifetime >= 50000) unlock('japan-bound'); if (d.lifetime >= 150000) unlock('grand-glow')
  if (['radiant', 'luminous', 'ambassador'].includes(d.tier.key) || d.lifetime >= d.thresholds.radiant) unlock('radiant'); if (d.lifetime >= d.thresholds.luminous) unlock('luminous')
  const refs = d.successfulReferrals; if (refs >= 1) unlock('referral-circle'); if (refs >= 3) unlock('referral-3'); if (refs >= 5) unlock('referral-5'); if (refs >= d.thresholds.ambassador) unlock('ambassador'); if (refs >= 25) unlock('referral-25'); if (refs >= 50) unlock('referral-50')
  if (d.routineCheckins >= 7) unlock('ritual-regular'); if (d.routineCheckins >= 30) unlock('ritual-devotee')
  if (d.streak >= 7) unlock('streak-7'); if (d.streak >= 30) unlock('streak-30'); if (d.streak >= 100) unlock('streak-100')
  if (s.reviews.some(r => r.verified)) unlock('review-maven'); if (s.reviews.filter(r => r.verified).length >= 5) unlock('review-5')
  if (s.lessonsDone.length >= 3) unlock('learner'); if (s.lessonsDone.length >= LESSONS.length) unlock('scholar')
  if (computeStreak(Object.keys(s.spins)) >= 7) unlock('spin-7')
  if (s.orders.length) unlock('first-order'); if (s.redemptions.length) unlock('first-redeem'); if (s.redemptions.filter(r => r.rewardId === 'coffee').length >= 5) unlock('coffee-club')
  const owned = new Set(s.orders.flatMap(o => o.items.flatMap(i => productById(i.productId)?.includes ?? [i.productId])))
  if (['essence', 'serum', 'cream'].every(p => owned.has(p))) unlock('complete-ritual')
  if (['cleanser', 'essence', 'serum', 'sculpt-serum', 'renew-serum', 'cream'].every(p => owned.has(p))) unlock('complete-7')
  const pmNights = [0, 1, 2, 3, 4, 5, 6].every(n => s.routineLog[today(daysAgo(n))]?.pm); if (pmNights) unlock('night-owl')
  if (s.member.joinedAt && Date.now() - new Date(s.member.joinedAt).getTime() > 365 * 864e5) unlock('anniversary')
}
export { PRODUCTS, REWARDS, TIERS, MILESTONES, MISSIONS, WEEKLY_CHALLENGES }
