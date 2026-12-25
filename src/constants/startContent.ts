import { ASSETS } from './assets'

/** Added once by scripts/db-setup.cjs. Afterwards all of this is edited in the admin panel. */
export const START_HERO_SLIDES = [
  {
    image_url: ASSETS.heroDesktop,
    image_mobile_url: ASSETS.heroMobile,
    title: "Nature's Superfoods | for a Healthier You",
    subtitle: 'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.',
    tag: 'Premium Edible Seeds',
    button_text: 'Shop Now',
    button_link: '/shop',
    display_order: 0,
    is_active: true,
  },
  {
    image_url: ASSETS.hero2Desktop,
    image_mobile_url: ASSETS.hero2Mobile,
    title: 'Start Your Day | the Healthy Way',
    subtitle: 'Add a spoonful of seeds to yogurt, oats or a smoothie for a simple, nourishing breakfast.',
    tag: 'Easy Daily Nutrition',
    button_text: 'See Recipes',
    button_link: '/recipes',
    display_order: 1,
    is_active: true,
  },
  {
    image_url: ASSETS.hero3Desktop,
    image_mobile_url: ASSETS.hero3Mobile,
    title: 'Pure, Whole Seeds, | Nothing Added',
    subtitle: 'Clean pumpkin, chia and sunflower seeds, sealed in resealable pouches of 250g, 500g and 1kg.',
    tag: 'No Preservatives',
    button_text: 'Shop Now',
    button_link: '/shop',
    display_order: 2,
    is_active: true,
  },
]

export const START_FAQS = [
  { question: 'Is anything added to the seeds?', answer: 'No. Our pumpkin, chia and sunflower seeds have no added salt, colour or preservatives.' },
  { question: 'How fast do you deliver?', answer: 'Usually 2 to 3 business days in major cities and 3 to 5 business days in the rest of India.' },
  { question: 'What payment options do you accept?', answer: 'Cash on Delivery. You pay when your order reaches you.' },
  {
    question: 'What if my order arrives damaged or wrong?',
    answer: 'WhatsApp or email us photos within 48 hours of delivery and we will send a free replacement or give you a full refund.',
  },
].map((faq, display_order) => ({ ...faq, display_order, is_active: true }))

export const START_ANNOUNCEMENT = {
  message: '100% Natural & Pure | Free Shipping Across India Above ₹499 | Secure & Safe Checkout',
  is_active: true,
}
