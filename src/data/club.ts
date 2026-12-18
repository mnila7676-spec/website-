import { asset } from '@/lib/asset'
export type TierKey = 'glow' | 'radiant' | 'luminous' | 'ambassador'
export interface Tier { key: TierKey; name: string; short: string; min: number; multiplier: number; benefits: string[]; color: string; icon: string; tagline: string; how: string }
/* Four tiers, per the Glow Club V1 framework. Ambassador is earned through successful referrals, not spend. */
export const TIERS: Tier[] = [
  { key: 'glow', name: 'Glow', short: 'Glow', min: 0, multiplier: 1, color: '#c9a55e', icon: 'leaf', tagline: 'Entry', how: 'Everyone starts here',
    benefits: ['Welcome reward and 1-for-1', '10 Glow Points per S$1', 'Member-only offers', 'Birthday reward', 'Challenges and the reward catalogue', 'Refer & Glow programme'] },
  { key: 'radiant', name: 'Radiant', short: 'Radiant', min: 5000, multiplier: 1.2, color: '#b8734a', icon: 'sparkle', tagline: 'Engagement', how: '5,000 tier points from purchases and referrals',
    benefits: ['1.2x points on every spend', 'Early access to selected products', 'Better birthday reward', 'Exclusive challenges', 'Member-only rewards', 'Bonus-point events'] },
  { key: 'luminous', name: 'Luminous', short: 'Luminous', min: 15000, multiplier: 1.5, color: '#8d8a86', icon: 'medal', tagline: 'Loyalty', how: '15,000 tier points from purchases and referrals',
    benefits: ['1.5x points on every spend', 'Premium rewards', 'Early product access', 'Priority support', 'Exclusive experiences', 'Special referral bonuses'] },
  { key: 'ambassador', name: 'Glow Ambassador', short: 'Ambassador', min: Infinity, multiplier: 1.5, color: '#6b1f3f', icon: 'crown', tagline: 'Advocacy', how: '10 successful referrals. Glow. Share. Inspire.',
    benefits: ['Highest referral rewards', 'Ambassador-only products', 'VIP experiences and events', 'Priority customer service', 'Early launches', 'Ambassador badge and leaderboard'] },
]
export const AMBASSADOR_REFERRALS = 10
export const DEFAULT_THRESHOLDS = { radiant: 5000, luminous: 15000, ambassador: AMBASSADOR_REFERRALS }
export const tierFor = (lifetime: number, referrals = 0, t = DEFAULT_THRESHOLDS): Tier => {
  if (referrals >= t.ambassador) return TIERS[3]
  if (lifetime >= t.luminous) return TIERS[2]
  if (lifetime >= t.radiant) return TIERS[1]
  return TIERS[0]
}
export const nextTier = (lifetime: number, referrals = 0, t = DEFAULT_THRESHOLDS): { tier: Tier; need: number; unit: 'points' | 'referrals' } | null => {
  if (referrals >= t.ambassador) return null
  if (lifetime < t.radiant) return { tier: TIERS[1], need: t.radiant - lifetime, unit: 'points' }
  if (lifetime < t.luminous) return { tier: TIERS[2], need: t.luminous - lifetime, unit: 'points' }
  return { tier: TIERS[3], need: t.ambassador - referrals, unit: 'referrals' }
}
export const PILLARS = [
  { key: 'shop', label: 'Shop', icon: 'bag', objective: 'Discover products and build your ritual' },
  { key: 'glow', label: 'Glow', icon: 'sun', objective: 'Earn for engagement and healthy skincare habits' },
  { key: 'share', label: 'Share', icon: 'users', objective: 'Give the glow to friends and be rewarded' },
  { key: 'belong', label: 'Belong', icon: 'crown', objective: 'Recognition, status and community' },
]
export const TAGLINES = { club: 'Your skincare journey, rewarded.', refer: 'Give the glow. Get rewarded.', ambassador: 'Glow. Share. Inspire.' }
export const POINT_VALUE_SGD = 0.005 // 1,000 Glow Points = S$5 of reward value, a 5% return at the base rate
export const FIRST_PURCHASE_BONUS = 500
export const REFERRAL_REWARD = 2000
export const REFERRAL_MIN_ORDER = 80 // a friend's first order must reach this before it can qualify
export const FRIEND_DISCOUNT = 15
export const QUALIFICATION_DAYS = 14
export interface ReferralMilestone { count: number; label: string; reward: string; bonus: number; badge?: string; tier?: boolean }
export const REFERRAL_MILESTONES: ReferralMilestone[] = [
  { count: 1, label: 'First friend', reward: '2,000 Glow Points', bonus: 0, badge: 'referral-circle' },
  { count: 3, label: 'Glow Circle', reward: '+1,000 bonus points', bonus: 1000, badge: 'referral-3' },
  { count: 5, label: 'Glow Giver', reward: '+2,000 bonus points and a Glow gift', bonus: 2000, badge: 'referral-5' },
  { count: 10, label: 'Glow Ambassador', reward: 'Ambassador status', bonus: 0, badge: 'ambassador', tier: true },
  { count: 25, label: 'Glow Icon', reward: 'Premium Glow experience', bonus: 0, badge: 'referral-25' },
  { count: 50, label: 'Signature', reward: 'Signature Ambassador reward', bonus: 0, badge: 'referral-50' },
]
export type ReferralStatus = 'invited' | 'clicked' | 'registered' | 'purchased' | 'pending' | 'qualified' | 'rewarded'
export const REFERRAL_STATES: { key: ReferralStatus; label: string; blurb: string }[] = [
  { key: 'invited', label: 'Invited', blurb: 'Your invitation was sent' },
  { key: 'clicked', label: 'Clicked', blurb: 'Your friend opened the link' },
  { key: 'registered', label: 'Registered', blurb: 'They joined Glow Club' },
  { key: 'purchased', label: 'Purchased', blurb: 'First order placed with 15% off' },
  { key: 'pending', label: 'Pending', blurb: 'Waiting for the qualification period' },
  { key: 'qualified', label: 'Qualified', blurb: 'Order kept, checks passed' },
  { key: 'rewarded', label: 'Rewarded', blurb: '2,000 Glow Points added' },
]
export const RULEBOOK = [
  ['Point value', '1,000 Glow Points = S$5 of reward value'], ['Purchase earning', '10 points per S$1 paid, a 5% return before tier multipliers'], ['Tier multipliers', 'Glow 1x · Radiant 1.2x · Luminous 1.5x on purchases only'], ['Tier qualification', 'Tier points come from purchases and qualified referrals. Games and check-ins never move your tier.'],
  ['Welcome and first order', '500 on joining · 500 on your first order'], ['Daily engagement', 'Check-in, routines, lessons and games pay 5 to 15 points each, capped at 60 a day and 1,200 a month'], ['Reviews', '150 points per verified purchase review, one per product per order'], ['Challenges', 'Weekly 100 to 150 · monthly 300'],
  ['Referral reward', '2,000 points once a friend’s first order of S$80 or more clears its 14-day return window. Five rewarded referrals a month.'], ['Friend discount', '15% off a friend’s first qualifying order'], ['Redemption limits', 'Each reward has a limit per member, shown on its page. High-value rewards are approved by the team.'], ['Vouchers', 'One voucher per order, minimum spend applies, not combined with other promotions'],
  ['Point expiry', '12 months after they are earned'], ['Refunds', 'Points from a refunded order are reversed, with a ledger record'], ['Fair play', 'One account per person, verified by mobile. Self-referrals, duplicate accounts and automated play forfeit points.'],
]
export interface Milestone { points: number; name: string; blurb: string; reward: string; rewardId?: string; image: string }
export const MILESTONES: Milestone[] = [
  { points: 2500, name: 'First Glow', blurb: 'Your first checkpoint.', reward: 'Coffee or Matcha within reach + First Glow badge', rewardId: 'coffee', image: asset('/images/rewards/coffee-cup.jpg') },
  { points: 5000, name: 'Glow Getter', blurb: 'A voucher is yours to claim.', reward: 'S$20 voucher within reach', rewardId: 'voucher-20', image: asset('/images/rewards/voucher.jpg') },
  { points: 10000, name: 'Ritual Maker', blurb: 'The ritual, in miniature.', reward: 'Kessora Discovery Set', rewardId: 'ritual-set', image: asset('/images/k7/essential-3.jpg') },
  { points: 20000, name: 'Spa Day', blurb: 'Time to recharge.', reward: 'Signature Facial', rewardId: 'facial', image: asset('/images/rewards/spa-retreat.jpg') },
  { points: 50000, name: 'Weekend Escape', blurb: 'Keep going.', reward: 'Staycation for Two', rewardId: 'staycation', image: asset('/images/rewards/staycation.jpg') },
  { points: 150000, name: 'Japan for Two', blurb: 'The ultimate escape.', reward: 'Return flights to Japan for two', rewardId: 'japan', image: asset('/images/rewards/japan-pagoda.jpg') },
]

export interface Mission { id: string; title: string; blurb: string; points: number; cadence: 'daily' | 'once' | 'weekly' | 'per-purchase'; icon: string; limitPerDay?: number }
export const MISSIONS: Mission[] = [
  { id: 'checkin', title: 'Daily Check-In', blurb: 'Keep your streak alive. Earn points every day.', points: 5, cadence: 'daily', icon: 'calendar' },
  { id: 'am', title: 'Complete AM routine', blurb: 'Confirm your morning ritual.', points: 5, cadence: 'daily', icon: 'sun' },
  { id: 'pm', title: 'Complete PM routine', blurb: 'Confirm your evening ritual.', points: 5, cadence: 'daily', icon: 'moon' },
  { id: 'learn', title: 'Learn & Earn', blurb: 'Read today\u2019s skincare tip and pass the quiz.', points: 15, cadence: 'daily', icon: 'book', limitPerDay: 1 },
  { id: 'review', title: 'Review a verified purchase', blurb: 'Share a useful review for a product you bought.', points: 150, cadence: 'per-purchase', icon: 'star' },
  { id: 'skin-profile', title: 'Complete your skin profile', blurb: 'Tell us about your skin for better recommendations.', points: 200, cadence: 'once', icon: 'face' },
  { id: 'refer', title: 'Refer a friend', blurb: 'Points arrive after your friend’s first order.', points: 2000, cadence: 'per-purchase', icon: 'users' },
  { id: 'visit', title: 'Visit Kessora', blurb: 'Scan the store code at the counter.', points: 50, cadence: 'once', icon: 'store' },
]
export const STREAK_BONUS = [0, 0, 1, 1, 2, 2, 3, 5] // extra points by streak day (index = day, capped at 7)
export const DAILY_ENGAGEMENT_CAP = 60
export const MONTHLY_ENGAGEMENT_CAP = 1200
export const LEADERBOARD_PURCHASE_CAP = 1000 // purchase points counted per week
export const WELCOME_POINTS = 500

export interface WeeklyChallenge { id: string; title: string; blurb: string; bonus: number; badge?: string; period: 'weekly' | 'monthly'; tasks: { id: string; label: string; target: number; mission: string }[] }
export const WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  { id: 'routines-5', title: 'Complete 5 routines', blurb: 'Gentle consistency, not perfection.', bonus: 100, period: 'weekly',
    tasks: [{ id: 'r', label: 'Routine check-ins', target: 5, mission: 'routine' }] },
  { id: 'barrier-reset', title: '7-Day Barrier Reset', blurb: 'Four routine check-ins, one lesson, one verified review.', bonus: 150, badge: 'barrier-reset', period: 'weekly',
    tasks: [
      { id: 'r', label: 'Routine check-ins', target: 4, mission: 'routine' },
      { id: 'l', label: 'Complete a lesson', target: 1, mission: 'learn' },
      { id: 'rev', label: 'Review a verified purchase', target: 1, mission: 'review' },
    ] },
  { id: 'glow-together', title: 'Glow Together', blurb: 'The monthly community challenge: invite, complete, learn, review.', bonus: 300, badge: 'glow-together', period: 'monthly',
    tasks: [
      { id: 'inv', label: 'Invite a friend', target: 1, mission: 'refer-invite' },
      { id: 'r', label: 'Complete a routine', target: 1, mission: 'routine' },
      { id: 'l', label: 'Learn something new', target: 1, mission: 'learn' },
      { id: 'rev', label: 'Review a product', target: 1, mission: 'review' },
    ] },
]
export const CHALLENGES = WEEKLY_CHALLENGES

export interface Achievement { id: string; name: string; blurb: string; icon: string; hidden?: boolean; category: 'milestone' | 'routine' | 'community' | 'learning' | 'referral' | 'play' }
/* Badges marked hidden belong to games that are switched off. They stay defined so earned ones are not lost. */
export const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first-glow', name: 'First Glow', blurb: 'Reach 2,500 lifetime points', icon: 'sparkle', category: 'milestone' },
  { id: 'glow-getter', name: 'Glow Getter', blurb: 'Reach 5,000 lifetime points', icon: 'sun', category: 'milestone' },
  { id: 'spa-retreat', name: 'Ritual Maker', blurb: 'Reach 10,000 lifetime points', icon: 'layers', category: 'milestone' },
  { id: 'weekend-ready', name: 'Spa Day', blurb: 'Reach 20,000 lifetime points', icon: 'leaf', category: 'milestone' },
  { id: 'japan-bound', name: 'Weekend Escape', blurb: 'Reach 50,000 lifetime points', icon: 'bag', category: 'milestone' },
  { id: 'grand-glow', name: 'Japan Bound', blurb: 'Reach 150,000 lifetime points', icon: 'torii', category: 'milestone' },
  { id: 'ritual-regular', name: 'Ritual Regular', blurb: '7 routine check-ins', icon: 'calendar-check', category: 'routine' },
  { id: 'ritual-devotee', name: 'Ritual Devotee', blurb: '30 routine check-ins', icon: 'calendar-check', category: 'routine' },
  { id: 'streak-7', name: 'Seven Days', blurb: '7-day check-in streak', icon: 'flame', category: 'routine' },
  { id: 'streak-30', name: 'Thirty Days', blurb: '30-day check-in streak', icon: 'flame', category: 'routine' },
  { id: 'streak-100', name: 'Century', blurb: '100-day check-in streak', icon: 'flame', category: 'routine' },
  { id: 'barrier-reset', name: 'Barrier Reset', blurb: 'Complete the 7-Day Barrier Reset challenge', icon: 'shield', category: 'routine' },
  { id: 'routine-builder', name: 'Routine Builder', blurb: 'Save your first day and night routine', icon: 'layers', category: 'routine' },
  { id: 'review-maven', name: 'Review Maven', blurb: 'Write a verified review', icon: 'pen', category: 'community' },
  { id: 'review-5', name: 'Trusted Voice', blurb: 'Write 5 verified reviews', icon: 'pen', category: 'community' },
  { id: 'referral-circle', name: 'First Friend', blurb: 'Your first successful referral', icon: 'users', category: 'referral' },
  { id: 'referral-3', name: 'Glow Circle', blurb: '3 successful referrals', icon: 'users', category: 'referral' },
  { id: 'referral-5', name: 'Glow Giver', blurb: '5 successful referrals', icon: 'gift', category: 'referral' },
  { id: 'ambassador', name: 'Glow Ambassador', blurb: '10 successful referrals', icon: 'crown', category: 'referral' },
  { id: 'referral-25', name: 'Glow Icon', blurb: '25 successful referrals', icon: 'sparkle', category: 'referral' },
  { id: 'referral-50', name: 'Signature Ambassador', blurb: '50 successful referrals', icon: 'medal', category: 'referral' },
  { id: 'glow-together', name: 'Glow Together', blurb: 'Complete the monthly community challenge', icon: 'users', category: 'community' },
  { id: 'learner', name: 'Curious Mind', blurb: 'Complete 3 lessons', icon: 'book', category: 'learning' },
  { id: 'scholar', name: 'Skin Scholar', blurb: 'Complete every lesson', icon: 'book', category: 'learning' },
  { id: 'first-order', name: 'First Ritual', blurb: 'Place your first order', icon: 'bag', category: 'milestone' },
  { id: 'complete-ritual', name: 'Essential Three', blurb: 'Own the Essential 3: mist, serum and cream', icon: 'layers', category: 'routine' },
  { id: 'complete-7', name: 'Complete Ritual', blurb: 'Own all six Kessora products', icon: 'crown', category: 'routine' },
  { id: 'first-redeem', name: 'Well Deserved', blurb: 'Redeem your first reward', icon: 'gift', category: 'milestone' },
  { id: 'coffee-club', name: 'Coffee Club', blurb: 'Redeem 5 coffees', icon: 'coffee', category: 'milestone' },
  { id: 'top-10', name: 'Top Ten', blurb: 'Finish a week in the top 10', icon: 'crown', category: 'community' },
  { id: 'radiant', name: 'Radiant', blurb: 'Reach Radiant tier', icon: 'sparkle', category: 'milestone' },
  { id: 'luminous', name: 'Luminous', blurb: 'Reach Luminous tier', icon: 'medal', category: 'milestone' },
  { id: 'first-scan', name: 'First Look', blurb: 'Complete your first Skin Scan', icon: 'face', category: 'learning' },
  { id: 'scan-4', name: 'Skin Diary', blurb: 'Complete four Skin Scans', icon: 'calendar-check', category: 'learning' },
  { id: 'skin-profile', name: 'Know Your Skin', blurb: 'Complete your skin profile', icon: 'face', category: 'learning' },
  { id: 'store-visit', name: 'In Person', blurb: 'Visit the Kessora store', icon: 'store', category: 'community' },
  { id: 'early-bird', name: 'Early Bird', blurb: 'Complete an AM routine before 8am', icon: 'sun', category: 'routine' },
  { id: 'night-owl', name: 'Night Owl', blurb: 'Complete a PM routine 7 nights in a row', icon: 'moon', category: 'routine' },
  { id: 'anniversary', name: 'One Year', blurb: 'Celebrate a year with Glow Club', icon: 'sparkle', category: 'milestone' },
  { id: 'race-first', hidden: true, name: 'Race Caller', blurb: 'Call your first Glow Race winner', icon: 'flame', category: 'play' },
  { id: 'race-podium', hidden: true, name: 'Podium Prophet', blurb: 'Call an exact 1-2-3 finish', icon: 'crown', category: 'play' },
  { id: 'race-10', hidden: true, name: 'Trackside Regular', blurb: 'Watch 10 Glow Races', icon: 'eye', category: 'play' },
  { id: 'first-spin', name: 'Glow Spinner', blurb: 'Take your first Glow Spin', icon: 'compass', category: 'play' },
  { id: 'spin-7', name: 'Lucky Week', blurb: 'Spin 7 days in a row', icon: 'crown', category: 'play' },
  { id: 'dive-first', hidden: true, name: 'First Dive', blurb: 'Finish your first Glow Dive', icon: 'droplet', category: 'play' },
  { id: 'dive-deep', hidden: true, name: 'Deep Water', blurb: 'Reach 300 m in Glow Dive', icon: 'compass', category: 'play' },
  { id: 'dive-full', hidden: true, name: 'Full Line', blurb: 'Surface with all ten catches', icon: 'medal', category: 'play' },
  { id: 'crush-first', name: 'First Match', blurb: 'Finish your first Beauty Crush board', icon: 'sparkle', category: 'play' },
  { id: 'crush-combo', name: 'Chain Reaction', blurb: 'Land a four-step cascade in Beauty Crush', icon: 'flame', category: 'play' },
  { id: 'target-hit', name: 'On Target', blurb: 'Beat a daily game target', icon: 'check-circle', category: 'play' },
  { id: 'daily-double', hidden: true, name: 'Daily Double', blurb: 'Play both daily games in one day', icon: 'layers', category: 'play' },
  { id: 'board-top3', name: 'Daily Podium', blurb: 'Finish in the top three of a daily board', icon: 'medal', category: 'play' },
  { id: 'board-first', name: 'Daily Champion', blurb: 'Take first place on a daily board', icon: 'crown', category: 'play' },
]

export const ACHIEVEMENTS: Achievement[] = ALL_ACHIEVEMENTS.filter(a => !a.hidden)

export interface Lesson { id: string; title: string; minutes: number; tag: string; summary: string; body: string[]; quiz: { q: string; options: string[]; answer: number } }
export const LESSONS: Lesson[] = [
  { id: 'barrier', title: 'Barrier care 101', minutes: 3, tag: 'Barrier', summary: 'What your moisture barrier does and how to keep it calm.',
    body: ['Your skin barrier is the outermost layer of the skin: a wall of cells held together by lipids in a specific ratio of ceramides, cholesterol and fatty acids.', 'When it is healthy, water stays in and irritants stay out. When it is damaged, skin feels tight, stings with products and looks dull.', 'The fastest route to repair: cleanse gently, pause strong actives for a week, and moisturise with a ceramide-rich cream morning and night.'],
    quiz: { q: 'Which lipid family is essential for a healthy barrier?', options: ['Ceramides', 'Silicones', 'Fragrance oils'], answer: 0 } },
  { id: 'layering', title: 'Layering serums', minutes: 2, tag: 'Routine', summary: 'The simple rule for what goes first.',
    body: ['Apply products from thinnest to thickest texture. Water-light serums first, creams last.', 'Give each layer 30 to 60 seconds to absorb before the next one.', 'Sunscreen is always the final morning step, regardless of texture.'],
    quiz: { q: 'What is the final step of a morning routine?', options: ['Serum', 'Sunscreen', 'Cleanser'], answer: 1 } },
  { id: 'spf', title: 'Why SPF every day', minutes: 2, tag: 'Protect', summary: 'UV comes through clouds and windows too.',
    body: ['Up to 80% of visible ageing is linked to UV exposure, and UVA passes through clouds and glass.', 'Two finger-lengths of sunscreen covers the face and neck. Reapply every two hours outdoors.', 'SPF protects the results of every other product you use.'],
    quiz: { q: 'How much sunscreen covers the face and neck?', options: ['A pea', 'Two finger-lengths', 'A teaspoon'], answer: 1 } },
  { id: 'vitc', title: 'Vitamin C, explained', minutes: 3, tag: 'Treat', summary: 'How it brightens, and how to use it well.',
    body: ['Vitamin C is an antioxidant that neutralises free radicals and slows pigment production for a brighter, more even tone.', 'Stabilised forms like 3-O-Ethyl Ascorbic Acid are gentler and last longer than pure L-ascorbic acid.', 'Use it in the morning under sunscreen for the best defence.'],
    quiz: { q: 'When is vitamin C most useful?', options: ['Only at night', 'In the morning under SPF', 'Only after exfoliating'], answer: 1 } },
  { id: 'double-cleanse', title: 'To double cleanse or not', minutes: 2, tag: 'Cleanse', summary: 'When one cleanse is enough.',
    body: ['Double cleansing removes sunscreen and makeup first, then cleans the skin itself.', 'If you wear light SPF and no makeup, one gentle cleanse is enough.', 'Over-cleansing strips the barrier. Lukewarm water and 30 seconds is the sweet spot.'],
    quiz: { q: 'What water temperature is best for cleansing?', options: ['Hot', 'Lukewarm', 'Ice cold'], answer: 1 } },
  { id: 'humidity', title: 'Skincare in humid climates', minutes: 2, tag: 'Routine', summary: 'Light layers for Singapore days.',
    body: ['Humidity does not mean skin is hydrated. Air-conditioning pulls water from the skin all day.', 'Use thinner layers in the morning and a fuller moisturiser at night.', 'A gel-cream or a thin layer of cream is plenty for daytime under SPF.'],
    quiz: { q: 'What dehydrates skin indoors?', options: ['Air-conditioning', 'Humidity', 'Drinking water'], answer: 0 } },
]

export interface SpinPrize { id: string; label: string; sub: string; short: string; kind: 'points' | 'shield' | 'express' | 'mini'; value: number; weight: number; icon: string; rare?: boolean }
export const SPIN_PRIZES: SpinPrize[] = [
  { id: 'p10', label: '+2', sub: 'Glow Points', short: 'POINTS', kind: 'points', value: 2, weight: 28, icon: 'sun' },
  { id: 'p20', label: '+3', sub: 'Glow Points', short: 'POINTS', kind: 'points', value: 3, weight: 24, icon: 'sun' },
  { id: 'shield', label: 'Shield', sub: 'Streak protection', short: 'STREAK SAVER', kind: 'shield', value: 1, weight: 5, icon: 'shield', rare: true },
  { id: 'p30', label: '+5', sub: 'Glow Points', short: 'POINTS', kind: 'points', value: 5, weight: 18, icon: 'sun' },
  { id: 'p50', label: '+8', sub: 'Glow Points', short: 'POINTS', kind: 'points', value: 8, weight: 12, icon: 'sparkle' },
  { id: 'express', label: 'Express', sub: 'Free express delivery', short: 'FREE DELIVERY', kind: 'express', value: 1, weight: 4, icon: 'truck', rare: true },
  { id: 'p80', label: '+15', sub: 'Glow Points', short: 'POINTS', kind: 'points', value: 15, weight: 7, icon: 'sparkle' },
  { id: 'mini', label: 'Mini', sub: 'Mini Cleanser sample', short: 'SAMPLE', kind: 'mini', value: 1, weight: 2, icon: 'gift', rare: true },
]
export const SPIN_RULES = ['One spin per day, after your daily check-in.', 'Odds are shown and identical for every member.', 'Prizes are small by design and never require a purchase.', 'Spin points count toward your daily engagement cap.']
