import { asset } from '@/lib/asset'
export type Step = 'cleanse' | 'prep' | 'treat' | 'hydrate' | 'sculpt'
export type Time = 'day' | 'night' | 'both'
export type Category = 'cleansers' | 'essences' | 'serums' | 'moisturisers' | 'spf' | 'tools' | 'sets' | 'minis'
export type Concern = 'dullness' | 'dehydration' | 'sensitivity' | 'barrier' | 'uneven-tone' | 'fine-lines' | 'sun-damage' | 'firmness'

export interface Product {
  id: string
  slug: string
  name: string
  tagline: string
  category: Category
  step: Step | 'all'
  time: Time
  price: number
  compareAt?: number
  size: string
  rating: number
  reviews: number
  image: string
  imageDark: string
  description: string
  benefits: string[]
  ingredients: { name: string; role: string }[]
  howToUse: string[]
  concerns: Concern[]
  skinTypes: string[]
  routine: 'AM' | 'PM' | 'AM / PM'
  giftEligible: boolean
  stock: number
  badge?: string
  includes?: string[]
  faqs: { q: string; a: string }[]
  usageDays: number
}

const K = (f: string) => asset(`/images/k7/${f}.jpg`)

export const PRODUCTS: Product[] = [
  {
    id: 'cleanser', slug: 'pdrn-gentle-cleanser', name: 'PDRN Gentle Cleanser', tagline: 'Cleanse · Comfort · Prepare',
    category: 'cleansers', step: 'cleanse', time: 'both', price: 58, size: '120 ml', rating: 4.8, reviews: 112,
    image: K('cleanser'), imageDark: K('cleanser'),
    description: 'A soft amino-acid gel that lifts away the day without stripping. Salmon PDRN from Korea and silybum keep skin calm and comfortable, so it feels clean, soft and ready for the next step.',
    benefits: ['Cleans without tightness', 'Amino-acid cleansing system', 'Removes sunscreen and light makeup', 'Morning and evening'],
    ingredients: [{ name: 'Amino Acid Cleansing System', role: 'Gentle, low-foam cleansing that respects the barrier' }, { name: 'Salmon PDRN Korea 1010 PPM', role: 'Comfort and barrier support' }, { name: 'Silybum', role: 'Antioxidant protection' }],
    howToUse: ['Pump once or twice into damp hands.', 'Massage over damp skin for 30 seconds.', 'Rinse with lukewarm water. Morning and evening as step one.'],
    concerns: ['barrier', 'sensitivity', 'dehydration'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: true, stock: 140,
    faqs: [{ q: 'Is it suitable for sensitive skin?', a: 'It is built around a mild amino-acid system. Patch test first if your skin is reactive.' }],
    usageDays: 55,
  },
  {
    id: 'essence', slug: 'pdrn-renewal-essence-spray', name: 'PDRN Renewal Essence Spray', tagline: 'Hydrate · Brighten · Repair',
    category: 'essences', step: 'prep', time: 'both', price: 78, size: '100 ml', rating: 4.8, reviews: 96,
    image: K('essence'), imageDark: K('essence'),
    description: 'An essence in a fine mist. Forty percent birch sap floods skin with water, patented niacinamide brightens and balances oil, and Korean salmon PDRN supports the barrier. One of the Essential 3.',
    benefits: ['Weightless hydration in a mist', 'Brightens and balances oil', 'Supports barrier repair', 'Preps skin for serum'],
    ingredients: [{ name: 'Birch Sap 40%', role: 'Intense hydration and soothing' }, { name: 'Patented Niacinamide 3%', role: 'Brightening and oil control' }, { name: 'Salmon PDRN Korea 1010 PPM', role: 'Collagen support and barrier repair' }, { name: 'Silybum', role: 'Antioxidant protection' }],
    howToUse: ['After cleansing, hold 20 cm from the face and mist three to four times.', 'Press in with clean palms.', 'Follow with serum. Re-mist during the day over makeup.'],
    concerns: ['dehydration', 'uneven-tone', 'dullness', 'barrier'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: true, stock: 110, badge: 'Essential 3',
    faqs: [{ q: 'Can I use it over makeup?', a: 'Yes. The mist is fine enough to refresh skin during the day.' }],
    usageDays: 45,
  },
  {
    id: 'serum', slug: 'vc-glow-boost-dual-action-serum', name: 'VC Glow Boost Dual-Action Serum', tagline: 'Brighten · Defend · Glow',
    category: 'serums', step: 'treat', time: 'day', price: 98, size: '30 ml', rating: 4.9, reviews: 148,
    image: K('serum'), imageDark: K('serum'),
    description: 'Pure vitamin C in a birch sap base. Brightens and defends by day, while patented niacinamide and five ceramides keep the barrier steady. One of the Essential 3.',
    benefits: ['Visibly brighter tone', 'Antioxidant daytime defence', 'Ceramide-cushioned, low sting', 'Sits well under sunscreen'],
    ingredients: [{ name: 'Pure Vitamin C 99.99%', role: 'Brightens and defends against daily stressors' }, { name: 'Birch Sap 60.9%', role: 'Hydrating base in place of plain water' }, { name: 'Patented Niacinamide 3%', role: 'Evens tone and refines pores' }, { name: '5-Ceramides', role: 'Barrier support' }],
    howToUse: ['After essence, press the button to fill the dropper.', 'Apply three to four drops to face and neck.', 'Follow with moisturiser, then sunscreen in the morning.'],
    concerns: ['dullness', 'uneven-tone', 'sun-damage'], skinTypes: ['All skin types'], routine: 'AM',
    giftEligible: true, stock: 120, badge: 'Best seller',
    faqs: [{ q: 'Can I use it with retinol?', a: 'Use this serum in the morning and VA Firming Micro-Sculpt Serum at night.' }],
    usageDays: 40,
  },
  {
    id: 'sculpt-serum', slug: 'va-firming-micro-sculpt-serum', name: 'VA Firming Micro-Sculpt Serum', tagline: 'Firm · Sculpt · Renew',
    category: 'serums', step: 'sculpt', time: 'night', price: 138, size: '30 ml', rating: 4.9, reviews: 131,
    image: K('sculpt-serum'), imageDark: K('sculpt-serum'),
    description: 'A golden night serum with suspended flakes. Bifida ferment, a patented peptide, Korean salmon PDRN and a measured dose of retinol work on firmness and texture while you sleep.',
    benefits: ['Firmer-looking contours', 'Smoother texture by morning', 'Measured 100 PPM retinol', 'Ferment-rich base'],
    ingredients: [{ name: 'Bifida Ferment Filtrate 55.62%', role: 'Ferment base that supports resilience' }, { name: 'Patented Conotoxin Peptide 1.0%', role: 'Smooths the look of expression lines' }, { name: 'Salmon PDRN Korea 1010 PPM', role: 'Supports firmness and repair' }, { name: 'Retinol 100 PPM', role: 'Renews texture gently' }],
    howToUse: ['At night, after essence, apply one to two pumps.', 'Smooth upward along the jaw and cheekbones.', 'Seal with PDRN Bounce & Firm Cream. Wear sunscreen the next day.'],
    concerns: ['firmness', 'fine-lines', 'uneven-tone'], skinTypes: ['Normal', 'Dry', 'Combination'], routine: 'PM',
    giftEligible: true, stock: 80, badge: 'Best seller',
    faqs: [{ q: 'Is it suitable for retinol beginners?', a: 'The dose is low. Start every other night and build up as your skin allows.' }],
    usageDays: 40,
  },
  {
    id: 'renew-serum', slug: 'youth-activate-serum', name: 'Youth-Activate Serum', tagline: 'Activate · Restore · Revive',
    category: 'serums', step: 'treat', time: 'both', price: 128, size: '30 ml', rating: 4.8, reviews: 74,
    image: K('renew-serum'), imageDark: K('renew-serum'),
    description: 'Blue serum beads that burst as you pump. Copper peptide GHK-Cu, NAD+ and Korean salmon DNA are kept separate until the moment of use for a fresh dose every time.',
    benefits: ['Freshly activated with every pump', 'Bouncier, more rested look', 'Copper peptide and NAD+', 'Lightweight gel texture'],
    ingredients: [{ name: 'Blue Copper Peptide GHK-Cu 1000 PPM', role: 'Supports firmness and bounce' }, { name: 'NAD+ 1000 PPM', role: 'Supports a rested, energised look' }, { name: 'Salmon DNA Korea 1010 PPM', role: 'Repair and comfort' }, { name: 'Sea Fennel Extract', role: 'Refines the look of texture' }],
    howToUse: ['Pump one to two times so the beads burst into the serum.', 'Press into clean skin after essence.', 'Use on nights when you skip the Micro-Sculpt Serum, or in the morning.'],
    concerns: ['fine-lines', 'firmness', 'dullness'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: true, stock: 70, badge: 'New',
    faqs: [{ q: 'Why are the beads separate?', a: 'Keeping the actives in beads protects them until the moment you pump.' }],
    usageDays: 40,
  },
  {
    id: 'eye-cream', slug: 'no-tox-firming-eye-cream', name: 'No Tox Firming Eye Cream', tagline: 'Tighten · Smooth · Revive',
    category: 'moisturisers', step: 'hydrate', time: 'both', price: 88, size: '15 ml', rating: 4.7, reviews: 58,
    image: K('eye-cream'), imageDark: K('eye-cream'),
    description: 'A firming eye cream with a cooling applicator tip. Made for skin tightening and youth revival around the eyes, with a texture that sits well under concealer.',
    benefits: ['Tighter-looking eye contour', 'Cooling applicator tip', 'Sits well under makeup', 'Morning and evening'],
    ingredients: [],
    howToUse: ['Squeeze a rice-grain amount onto the applicator tip.', 'Glide from the inner corner outward, under the eye and along the brow bone.', 'Tap in any excess with your ring finger.'],
    concerns: ['fine-lines', 'firmness'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: true, stock: 90, badge: 'New',
    faqs: [{ q: 'Can I use it on the eyelid?', a: 'Keep it to the orbital bone and avoid the lash line.' }],
    usageDays: 60,
  },
  {
    id: 'cream', slug: 'pdrn-bounce-firm-cream', name: 'PDRN Bounce & Firm Cream', tagline: 'Bounce · Firm · Seal',
    category: 'moisturisers', step: 'hydrate', time: 'both', price: 118, size: '50 g', rating: 4.9, reviews: 163,
    image: K('cream'), imageDark: K('cream'),
    description: 'The cream that closes every routine. A rich but breathable texture with Korean salmon PDRN that leaves skin bouncy, firm to the touch and sealed in for the day or night. One of the Essential 3.',
    benefits: ['Bouncy, cushioned finish', 'Firmer feel over time', 'Seals in every step before it', 'Day and night'],
    ingredients: [{ name: 'Salmon PDRN Korea', role: 'Supports bounce, firmness and repair' }],
    howToUse: ['Warm a pearl-sized amount between fingertips.', 'Press over face and neck as the last step.', 'In the morning, follow with sunscreen.'],
    concerns: ['firmness', 'barrier', 'dehydration', 'fine-lines'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: true, stock: 100, badge: 'Best seller',
    faqs: [{ q: 'Is it too rich for humid weather?', a: 'Use a smaller amount in the morning and a fuller layer at night.' }],
    usageDays: 50,
  },
  {
    id: 'essential-3', slug: 'the-essential-3', name: 'The Essential 3', tagline: 'Mist · Brighten · Firm',
    category: 'sets', step: 'all', time: 'both', price: 265, compareAt: 294, size: '3 products', rating: 4.9, reviews: 88,
    image: K('essential-3'), imageDark: K('hero'),
    description: 'A focused place to begin. PDRN Renewal Essence Spray, VC Glow Boost Dual-Action Serum and PDRN Bounce & Firm Cream: three steps that cover hydration, brightness and firmness.',
    benefits: ['Three full-size products', 'Save S$29', 'A complete routine in three steps', 'Earn 2,650 Glow Points'],
    ingredients: [], howToUse: ['Mist the essence, press in the serum, seal with the cream. Morning and evening.'],
    concerns: ['dullness', 'dehydration', 'firmness'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: false, stock: 40, includes: ['essence', 'serum', 'cream'], badge: 'Start here',
    faqs: [], usageDays: 40,
  },
  {
    id: 'complete-7', slug: 'the-complete-7', name: 'The Complete 7', tagline: 'The full Kessora ritual',
    category: 'sets', step: 'all', time: 'both', price: 598, compareAt: 706, size: '7 products', rating: 4.9, reviews: 41,
    image: K('collection'), imageDark: K('collection'),
    description: 'Everything in the Kessora collection for those who enjoy a fuller ritual: cleanser, essence spray, both treatment serums, the vitamin C serum, eye cream and the Bounce & Firm Cream.',
    benefits: ['Seven full-size products', 'Save S$108', 'The whole day and night ritual', 'Earn 5,980 Glow Points'],
    ingredients: [], howToUse: ['Day: cleanse, mist, VC serum, eye cream, cream. Night: cleanse, mist, Micro-Sculpt or Youth-Activate, eye cream, cream.'],
    concerns: ['dullness', 'dehydration', 'barrier', 'firmness', 'fine-lines'], skinTypes: ['All skin types'], routine: 'AM / PM',
    giftEligible: false, stock: 20, includes: ['cleanser', 'essence', 'serum', 'sculpt-serum', 'renew-serum', 'eye-cream', 'cream'], badge: 'Save 15%',
    faqs: [], usageDays: 50,
  },
  {
    id: 'mini-cleanser', slug: 'mini-pdrn-gentle-cleanser', name: 'Mini Cleanser', tagline: 'PDRN Gentle Cleanser, 30 ml',
    category: 'minis', step: 'cleanse', time: 'both', price: 18, size: '30 ml', rating: 4.7, reviews: 40,
    image: K('cleanser'), imageDark: K('cleanser'),
    description: 'Travel-size PDRN Gentle Cleanser.', benefits: ['Travel-friendly', 'Same gentle formula'], ingredients: [], howToUse: ['Massage onto damp skin, rinse.'],
    concerns: ['sensitivity'], skinTypes: ['All skin types'], routine: 'AM / PM', giftEligible: true, stock: 200, faqs: [], usageDays: 12,
  },
  {
    id: 'mini-serum', slug: 'travel-vc-glow-boost-serum', name: 'Travel VC Serum', tagline: 'VC Glow Boost Serum, 10 ml',
    category: 'minis', step: 'treat', time: 'day', price: 36, size: '10 ml', rating: 4.8, reviews: 36,
    image: K('serum'), imageDark: K('serum'),
    description: 'Ten millilitres of VC Glow Boost Dual-Action Serum for travel or a first try.', benefits: ['Two weeks of glow', 'Cabin-bag ready'], ingredients: [], howToUse: ['Apply 3 to 4 drops to clean skin.'],
    concerns: ['dullness'], skinTypes: ['All skin types'], routine: 'AM', giftEligible: true, stock: 180, faqs: [], usageDays: 14,
  },
  {
    id: 'mini-cream', slug: 'mini-pdrn-bounce-firm-cream', name: 'Mini Bounce & Firm Cream', tagline: 'PDRN Bounce & Firm Cream, 15 g',
    category: 'minis', step: 'hydrate', time: 'both', price: 38, size: '15 g', rating: 4.8, reviews: 29,
    image: K('cream'), imageDark: K('cream'),
    description: 'A fifteen-gram PDRN Bounce & Firm Cream for travel and flights.', benefits: ['Flight-friendly', 'Instant comfort'], ingredients: [], howToUse: ['Press a pea-sized amount over face and neck.'],
    concerns: ['barrier'], skinTypes: ['All skin types'], routine: 'AM / PM', giftEligible: true, stock: 160, faqs: [], usageDays: 18,
  },
]

export const productById = (id: string) => PRODUCTS.find(p => p.id === id)
export const productBySlug = (slug: string) => PRODUCTS.find(p => p.slug === slug)
export const BEST_SELLERS = ['cream', 'serum', 'sculpt-serum', 'essence']
export const STEPS: { key: Step; label: string; blurb: string; num: string; icon: string }[] = [
  { key: 'cleanse', num: '01', label: 'Cleanse', blurb: 'Clean, comfort, prepare.', icon: 'droplet' },
  { key: 'prep', num: '02', label: 'Prep', blurb: 'Essence mist to hydrate and prime.', icon: 'sparkle' },
  { key: 'treat', num: '03', label: 'Treat', blurb: 'Brighten by day, activate by night.', icon: 'bottle' },
  { key: 'sculpt', num: '04', label: 'Sculpt', blurb: 'Firm and lift the contours.', icon: 'layers' },
  { key: 'hydrate', num: '05', label: 'Hydrate', blurb: 'Seal the cycle in.', icon: 'jar' },
]
export const RITUALS: { key: 'day' | 'night'; label: string; title: string; blurb: string; icon: string; ids: string[] }[] = [
  { key: 'day', label: 'Day', title: 'The Day Ritual', blurb: 'Mist, brighten, firm. Light layers that sit under sunscreen and makeup.', icon: 'sun', ids: ['cleanser', 'essence', 'serum', 'eye-cream', 'cream'] },
  { key: 'night', label: 'Night', title: 'The Night Ritual', blurb: 'Renew and sculpt while you sleep, then seal it in with PDRN.', icon: 'moon', ids: ['cleanser', 'essence', 'sculpt-serum', 'eye-cream', 'cream'] },
]
/* Lifestyle photography per product: light finish, dark finish */
export const LIFESTYLE: Record<string, string[]> = {
  cleanser: [K('ritual-1'), K('collection')],
  essence: [K('ritual-2'), K('hero')],
  serum: [K('ritual-3'), K('popup'), K('hero')],
  'sculpt-serum': [K('collection')],
  'renew-serum': [K('collection')],
  'eye-cream': [K('ritual-4'), K('collection')],
  cream: [K('hold'), K('ritual-5'), K('model'), K('popup')],
  'essential-3': [K('popup')],
}
export const galleryFor = (p: Product) => { const base = p.id.replace('mini-', ''); const l = LIFESTYLE[base]; return [...new Set([p.image, p.imageDark, ...(l ?? [])])] }
export const forTime = (p: Product, t: 'day' | 'night') => p.time === 'both' || p.time === t
export const CONCERNS: { key: Concern; label: string; blurb: string }[] = [
  { key: 'dullness', label: 'Dullness', blurb: 'Skin that looks tired and lacks radiance.' },
  { key: 'dehydration', label: 'Dehydration', blurb: 'Tightness, fine dehydration lines and a papery feel.' },
  { key: 'barrier', label: 'Damaged barrier', blurb: 'Stinging, flaking and sensitivity after actives.' },
  { key: 'sensitivity', label: 'Sensitivity', blurb: 'Redness and reactivity to new products.' },
  { key: 'uneven-tone', label: 'Uneven tone', blurb: 'Post-blemish marks and patchy pigmentation.' },
  { key: 'fine-lines', label: 'Fine lines', blurb: 'Early lines around the eyes and mouth.' },
  { key: 'sun-damage', label: 'Sun damage', blurb: 'Freckling, spots and loss of firmness from UV.' },
  { key: 'firmness', label: 'Loss of firmness', blurb: 'Softening along the jawline, cheeks and neck.' },
]
export const POINTS_PER_DOLLAR = 10
export const FREE_SHIPPING_THRESHOLD = 80
export const SHIPPING_FEE = 6
export const money = (n: number) => `S$${n % 1 === 0 ? n : n.toFixed(2)}`
export const pts = (n: number) => n.toLocaleString('en-SG')
