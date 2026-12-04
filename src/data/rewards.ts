import { asset } from '@/lib/asset'
export type RewardCategory = 'everyday' | 'glow' | 'experience' | 'hero'
export interface Reward {
  id: string
  name: string
  blurb: string
  category: RewardCategory
  points: number
  image: string
  description: string
  eligibility: string
  validity: string
  availability: string
  stock: number | null
  redemptionSteps: string[]
  terms: string[]
  hero?: boolean
  requiresApproval?: boolean
  minTier?: 'glow' | 'radiant' | 'luminous' | 'ambassador'
  /** How many times one member may redeem this within a rolling number of days. */
  limit?: { count: number; days: number }
  /** For vouchers: the discount in S$ and the minimum basket it applies to. */
  voucherValue?: number
  minSpend?: number
}

/* Catalogue pricing. Vouchers and partner rewards cost about 200 points per S$1 of value
   (1,000 points = S$5). Kessora's own products are a little better value, to keep rewards in the ritual.
   Every reward has a per-member limit so a balance cannot be drained into resale. */
const lim = (count: number, days: number) => ({ count, days })
const limitText = (l: { count: number; days: number }) => `Limit ${l.count} per member every ${l.days} days.`
const voucher = (value: number, points: number, minSpend: number): Reward => ({
  id: `voucher-${value}`, name: `S$${value} Kessora Voucher`, blurb: value >= 50 ? 'A bigger treat, better value.' : 'Treat yourself beautifully.', category: 'everyday', points, image: asset('/images/rewards/voucher.jpg'),
  description: `S$${value} off your next Kessora order, online or in store.`,
  eligibility: 'All Glow Club members', validity: '90 days from redemption', availability: 'Always available', stock: null, limit: lim(2, 30), voucherValue: value, minSpend,
  redemptionSteps: ['Redeem to add the voucher to your wallet.', 'Apply it at checkout with one tap.'],
  terms: [`Minimum spend S$${minSpend}.`, 'One voucher per order. Not combined with other promotions.', 'Cannot be applied to previous orders or exchanged for cash.', limitText(lim(2, 30))] })

export const REWARDS: Reward[] = [
  { id: 'express-delivery', name: 'Express Delivery', blurb: 'Same-day, complimentary.', category: 'everyday', points: 800, image: asset('/images/rewards/express.jpg'),
    description: 'Complimentary same-day express delivery on your next order, anywhere in Singapore.',
    eligibility: 'All Glow Club members', validity: '60 days from redemption', availability: 'Always available', stock: null, limit: lim(2, 30),
    redemptionSteps: ['Redeem to save it to your wallet.', 'Select express delivery at checkout at no charge.'],
    terms: ['Orders placed before 2pm.', 'Singapore addresses only.', limitText(lim(2, 30))] },
  { id: 'coffee', name: 'Coffee or Matcha', blurb: 'A little glow, on us.', category: 'everyday', points: 1200, image: asset('/images/rewards/coffee.jpg'),
    description: 'One handcrafted coffee or ceremonial matcha at any Kessora partner café.',
    eligibility: 'All Glow Club members', validity: '30 days from redemption', availability: 'Always available', stock: null, limit: lim(4, 30),
    redemptionSteps: ['Redeem in your wallet to receive a QR code.', 'Show the code at any partner café.', 'Enjoy. Points are deducted on redemption.'],
    terms: ['One drink up to S$7 in value.', 'Not exchangeable for cash.', 'Partner list shown in the app.', limitText(lim(4, 30))] },
  voucher(10, 2000, 40),
  voucher(20, 4000, 80),
  voucher(50, 9500, 180),
  { id: 'birthday-gift', name: 'Birthday Gift', blurb: 'A deluxe mini, from us.', category: 'everyday', points: 0, image: asset('/images/rewards/gift-box.jpg'),
    description: 'A complimentary deluxe miniature during your birthday month. A Radiant and Luminous benefit.',
    eligibility: 'Radiant and above', validity: 'Your birthday month', availability: 'Once a year', stock: null, minTier: 'radiant', limit: lim(1, 330),
    redemptionSteps: ['Add your birthday in your profile.', 'Claim during your birthday month.', 'Added to your next order or collected in store.'],
    terms: ['One gift per member per year.', 'Birthday must be added at least 30 days before and cannot be changed afterwards.'] },
  { id: 'mini-cleanser', name: 'Mini Cleanser', blurb: 'PDRN Gentle Cleanser, 30 ml.', category: 'glow', points: 2500, image: asset('/images/k7/cleanser.jpg'),
    description: 'A travel-size PDRN Gentle Cleanser delivered with your next order or collected in store.',
    eligibility: 'All Glow Club members', validity: '90 days from redemption', availability: 'In stock', stock: 120, limit: lim(1, 60),
    redemptionSteps: ['Redeem to reserve your mini.', 'Add it to your next order or collect in store.'],
    terms: ['While stocks last.', limitText(lim(1, 60))] },
  { id: 'mini-serum', name: 'Travel VC Serum', blurb: 'VC Glow Boost Serum, 10 ml.', category: 'glow', points: 4500, image: asset('/images/k7/serum.jpg'),
    description: 'Ten millilitres of VC Glow Boost Dual-Action Serum for travel or a first try.',
    eligibility: 'All Glow Club members', validity: '90 days from redemption', availability: 'In stock', stock: 90, limit: lim(1, 60),
    redemptionSteps: ['Redeem to reserve your travel serum.', 'Add it to your next order or collect in store.'],
    terms: ['While stocks last.', limitText(lim(1, 60))] },
  { id: 'ritual-set', name: 'Kessora Discovery Set', blurb: 'The ritual, in miniature.', category: 'glow', points: 9000, image: asset('/images/k7/essential-3.jpg'),
    description: 'A trio of deluxe minis: cleanser, VC serum and Bounce & Firm Cream. Two weeks of the ritual.',
    eligibility: 'All Glow Club members', validity: '90 days from redemption', availability: 'Limited', stock: 48, limit: lim(1, 90),
    redemptionSteps: ['Redeem to reserve the set.', 'Shipped with your next order or collected in store.'],
    terms: ['While stocks last.', limitText(lim(1, 90))] },
  { id: 'serum-full', name: 'VC Glow Boost Dual-Action Serum', blurb: 'Full size, 30 ml.', category: 'glow', points: 15000, image: asset('/images/k7/serum.jpg'),
    description: 'A full-size VC Glow Boost Dual-Action Serum on the house.',
    eligibility: 'All Glow Club members', validity: '90 days from redemption', availability: 'In stock', stock: 60, limit: lim(1, 90),
    redemptionSteps: ['Redeem to reserve.', 'Shipped free or collected in store.'],
    terms: ['While stocks last.', 'Not for resale.', limitText(lim(1, 90))] },
  { id: 'cream-full', name: 'PDRN Bounce & Firm Cream', blurb: 'Full size, 50 g.', category: 'glow', points: 18000, image: asset('/images/k7/cream.jpg'),
    description: 'A full-size PDRN Bounce & Firm Cream on the house.',
    eligibility: 'All Glow Club members', validity: '90 days from redemption', availability: 'In stock', stock: 40, limit: lim(1, 90),
    redemptionSteps: ['Redeem to reserve.', 'Shipped free or collected in store.'],
    terms: ['While stocks last.', 'Not for resale.', limitText(lim(1, 90))] },
  { id: 'facial', name: 'Signature Facial', blurb: 'Recharge and restore.', category: 'experience', points: 20000, image: asset('/images/rewards/facial.jpg'), requiresApproval: true,
    description: 'A 75-minute Kessora Signature Facial at our partner studio.',
    eligibility: 'All Glow Club members, account open 30 days or more', validity: '6 months from redemption', availability: '12 slots this month', stock: 12, limit: lim(1, 180),
    redemptionSteps: ['Redeem to submit your request. Points are held, not deducted.', 'Our team confirms within 2 working days.', 'Book your slot in the app or by WhatsApp.'],
    terms: ['Subject to studio availability.', '24-hour cancellation policy.', 'Non-transferable.', limitText(lim(1, 180))] },
  { id: 'dinner', name: 'Dinner for Two', blurb: 'A night to remember.', category: 'experience', points: 24000, image: asset('/images/rewards/dinner.jpg'), requiresApproval: true,
    description: 'A three-course dinner for two at a partner restaurant.',
    eligibility: 'All Glow Club members, account open 30 days or more', validity: '3 months from redemption', availability: 'Limited', stock: 20, limit: lim(1, 180),
    redemptionSteps: ['Redeem to submit your request. Points are held, not deducted.', 'Our team confirms within 2 working days.', 'Reserve directly with the restaurant.'],
    terms: ['Beverages not included.', 'Excludes public holidays.', 'Non-transferable.', limitText(lim(1, 180))] },
  { id: 'wellness', name: 'Wellness Session', blurb: 'Breathe, stretch, reset.', category: 'experience', points: 26000, image: asset('/images/rewards/spa-retreat.jpg'), requiresApproval: true,
    description: 'A 90-minute private wellness session: guided breathwork, stretch and a mini facial massage.',
    eligibility: 'Radiant and above', validity: '6 months', availability: 'Limited', stock: 8, minTier: 'radiant', limit: lim(1, 180),
    redemptionSteps: ['Redeem to submit your request. Points are held, not deducted.', 'Book with the partner studio once confirmed.'],
    terms: ['Subject to availability.', 'Non-transferable.', limitText(lim(1, 180))] },
  { id: 'staycation', name: 'Staycation for Two', blurb: 'Relax and unwind together.', category: 'experience', points: 50000, image: asset('/images/rewards/staycation.jpg'),
    description: 'One night for two at a partner boutique hotel, breakfast included.',
    eligibility: 'Radiant and above', validity: '12 months from redemption', availability: '4 available', stock: 4, minTier: 'radiant', requiresApproval: true, limit: lim(1, 365),
    redemptionSteps: ['Redeem to submit a request. Points are held, not deducted.', 'Our team confirms within 3 working days.', 'Receive your booking voucher by email.'],
    terms: ['Blackout dates apply.', 'Subject to hotel availability.', 'Non-transferable.', limitText(lim(1, 365))] },
  { id: 'japan', name: 'Glow Club Japan Experience', blurb: 'Flights for two. The annual hero reward.', category: 'hero', points: 150000, image: asset('/images/rewards/japan-hero.jpg'), hero: true, requiresApproval: true, minTier: 'luminous', limit: lim(1, 730),
    description: 'Two-way economy flights to Japan for two, with a defined travel period and a limited number each year. The Glow Club hero reward, earned through long-term loyalty.',
    eligibility: 'Luminous and above, account in good standing, member for 12 months or more. Limited to 4 a year.', validity: '2 years from redemption', availability: '1 per quarter · 4 a year', stock: 1,
    redemptionSteps: ['Redeem to submit your request. Points are held, not deducted.', 'Kessora verifies eligibility and approves within 5 working days.', 'Choose your dates with our travel partner.'],
    terms: ['Travel period: 1 March to 30 November, economy class, accommodation not included.', 'Blackout dates apply during peak holidays.', 'Taxes and surcharges included up to S$180 per person.', 'Non-transferable and not exchangeable for cash. Expires 2 years from redemption.', 'Public announcement only with your consent.'] },
]
export const rewardById = (id: string) => REWARDS.find(r => r.id === id)
export const REWARD_TABS: { key: RewardCategory; label: string }[] = [
  { key: 'everyday', label: 'Everyday' }, { key: 'glow', label: 'Glow' }, { key: 'experience', label: 'Experience' }, { key: 'hero', label: 'Hero' },
]
