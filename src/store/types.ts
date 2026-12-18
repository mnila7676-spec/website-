import type { TierKey, ReferralStatus } from '@/data/club'

export interface Address { id: string; label: string; line1: string; line2?: string; postal: string; isDefault: boolean }
export interface Member {
  id: string; memberId: string; firstName: string; lastName: string; nickname?: string; email: string; mobile: string
  joinedAt: string; birthday?: string; skinProfile?: { type: string; concerns: string[]; goal: string }
  consent: { marketing: boolean; publicActivity: boolean; push: boolean }
  addresses: Address[]; referralCode: string
  oneForOneUsed: boolean; welcomeSeen: boolean; storeVisited: boolean
  streakProtectionMonth?: string
}
export type LedgerType = 'earn' | 'spend' | 'pending' | 'reversal' | 'expire' | 'adjust' | 'release'
export interface LedgerEntry { id: string; ts: string; type: LedgerType; source: string; points: number; note: string; leaderboardEligible: boolean }
export interface CartItem { productId: string; qty: number; gift?: boolean }
export interface OrderItem { productId: string; qty: number; price: number; gift?: boolean }
export interface Order { id: string; ts: string; items: OrderItem[]; subtotal: number; discount: number; shipping: number; total: number; status: 'processing' | 'shipped' | 'delivered' | 'refunded'; pointsEarned: number; voucherUsed?: string; express?: boolean; address: string; pointsAt: number; creditPoints?: number; creditValue?: number }
export interface Redemption { id: string; rewardId: string; ts: string; points: number; status: 'pending' | 'approved' | 'fulfilled' | 'rejected' | 'used'; code: string; note?: string }
export interface Review { id: string; productId: string; rating: number; text: string; ts: string; verified: boolean; orderId?: string }
export interface Referral { id: string; name: string; email: string; ts: string; status: ReferralStatus; rewardedAt?: string }
export interface AuditEntry { id: string; ts: string; actor: string; action: string; detail: string }
export interface UserActivity { id: string; type: string; text: string; ts: string; icon: string }
export interface AdminSettings {
  tickerEnabled: boolean; scrollModalEnabled: boolean; giftDrawerEnabled: boolean; modalScrollPercent: number; modalDelaySeconds: number
  missionPoints: Record<string, number>; rewardStock: Record<string, number | null>; hiddenActivity: string[]; approvedActivity: string[]
  activityTypes: Record<string, boolean>; announcement: string
  pointsPerDollar: number; welcomePoints: number; firstPurchaseBonus: number; referralReward: number; friendDiscount: number; qualificationDays: number; referralLimit: number
  thresholds: { radiant: number; luminous: number; ambassador: number }
  race: { win: number; podium: number; dailyCap: number; freeEntries: number; enabled: boolean }
  /** Ritual & Privilege: the monthly offer a member unlocks with one purchase. Edited by admin. */
  privilege: { enabled: boolean; title: string; body: string; terms: string }
  /** Tier names and benefits, editable so final copy can be pasted in without a code change. */
  tierContent: Record<string, { name: string; benefits: string[] }>
  tiersPending: boolean
  creditCapPercent: number
  affiliateRate: number
}
export interface AffiliateSale { id: string; ts: string; orderId: string; amount: number; commission: number; status: 'pending' | 'approved' | 'paid' }
export interface AffiliatePayout { id: string; ts: string; amount: number; status: 'scheduled' | 'paid'; method: string }
export interface Affiliate { id: string; name: string; email: string; platform: string; handle: string; audience: string; why: string; code: string; status: 'pending' | 'approved' | 'rejected'; appliedAt: string; approvedAt?: string; rate: number; clicks: number; sales: AffiliateSale[]; payouts: AffiliatePayout[] }
export interface Privilege { month: string; orderId: string; title: string; code: string; ts: string }
export type GameKey = 'dive' | 'crush'
export interface GameState { best: Record<string, Partial<Record<GameKey, number>>>; plays: Record<string, Partial<Record<GameKey, number>>>; rewarded: Record<string, string[]>; allTime: Partial<Record<GameKey, number>> }
export interface RacePick { roundId: string; roundIndex: number; win: string; podium?: string[]; ts: string; settled?: boolean; result?: string[]; points?: number }
export interface State {
  race: { picks: RacePick[]; entries: Record<string, number> }
  games: GameState
  scans: { ts: string; overall: number; scores: Record<string, number> }[]
  affiliates: Affiliate[]
  affiliateSession: string | null
  refVisit: { code: string; ts: string } | null
  privileges: Privilege[]
  version: number
  member: Member | null
  ledger: LedgerEntry[]
  cart: CartItem[]
  wishlist: string[]
  orders: Order[]
  routine: { am: string[]; pm: string[]; savedAt?: string }
  routineLog: Record<string, { am?: string; pm?: string }>
  checkins: string[]
  missionsDone: Record<string, string[]>
  lessonsDone: string[]
  reviews: Review[]
  referrals: Referral[]
  redemptions: Redemption[]
  savedRewards: string[]
  achievements: Record<string, string>
  weeklyBonusClaimed: string[]
  spins: Record<string, string>
  streakShields: number
  seenAchievements: string[]
  userActivity: UserActivity[]
  audit: AuditEntry[]
  admin: AdminSettings
  prompts: { barDismissed: boolean; rewardReveal: boolean; giftDrawerSeenFor: string[] }
  demoSeeded?: boolean
  lastVisit?: string
}
export type TierRef = TierKey
