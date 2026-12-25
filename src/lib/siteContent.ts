import { ASSETS } from '@/constants/assets'
import { sanitizeLike } from '@/lib/sanitizeContent'

/**
 * Everything on the website outside the home page sections: brand, contact details, menu, footer and the
 * text of every page. Same idea as lib/homeContent.ts: these are the defaults, whatever the admin saves is
 * merged on top, and the form in Admin > Website Pages is generated from this shape.
 *
 * Fields called `body` are long texts. An empty line starts a new paragraph and "- " starts a bullet point.
 */
export const SITE_DEFAULTS = {
  brand: {
    siteName: 'SAFA NATURALS',
    tagline: 'Premium Edible Seeds',
    logoImage: ASSETS.logoDark,
    logoOnDarkImage: ASSETS.logoLight,
    iconImage: ASSETS.icon,
  },

  contact: {
    phone: '+91 70004 34523',
    whatsappNumber: '917000434523',
    email: 'safanaturals.in@gmail.com',
    city: 'Jirapur',
    district: 'Rajgarh',
    state: 'Madhya Pradesh',
    pinCode: '465691',
    workingHours: 'Monday to Saturday, 9 AM to 7 PM',
    instagramLink: 'https://www.instagram.com/safanaturals_/',
    facebookLink: 'https://www.facebook.com/profile.php?id=61597778528618',
    youtubeLink: '',
  },

  header: {
    menu: [
      { label: 'Home', href: '/' },
      { label: 'Shop', href: '/shop' },
      { label: 'About', href: '/about' },
      { label: 'Benefits', href: '/benefits' },
      { label: 'Recipes', href: '/recipes' },
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: '/contact' },
    ],
  },

  footer: {
    paragraph: 'Premium Edible Seeds for a Healthier You',
    linksTitle: 'Quick Links',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Shop', href: '/shop' },
      { label: 'About Us', href: '/about' },
      { label: 'Benefits', href: '/benefits' },
      { label: 'Recipes', href: '/recipes' },
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: '/contact' },
    ],
    supportTitle: 'Customer Support',
    policiesTitle: 'Our Policies',
    policyLinks: [
      { label: 'Shipping Policy', href: '/shipping-policy' },
      { label: 'Return & Refund Policy', href: '/refund-policy' },
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
    ],
    copyright: 'All rights reserved.',
  },

  aboutPage: {
    eyebrow: 'Our Story',
    titleFirst: 'Good food starts',
    titleHighlight: 'small',
    paragraph: 'We are SAFA NATURALS, a seed company from Jirapur in Madhya Pradesh. We keep it simple: good seeds and nothing added.',
    stepsTitleFirst: 'From farm',
    stepsTitleHighlight: 'to pouch',
    steps: [
      { icon: 'Sprout', title: 'Sourced with care', description: 'We choose pumpkin, chia and sunflower seeds from farms and suppliers we trust.' },
      { icon: 'ScanSearch', title: 'Cleaned and checked', description: 'Seeds are sorted so that what reaches you is clean, whole and even.' },
      { icon: 'PackageCheck', title: 'Packed hygienically', description: 'They are sealed in resealable pouches in 250g, 500g and 1kg sizes.' },
      { icon: 'Truck', title: 'Sent to your door', description: 'We ship across India, with tracking details once your order is on its way.' },
    ],
    buttonText: 'Shop all seeds',
    buttonLink: '/shop',
    seoTitle: 'About Us',
    seoDescription: 'SAFA NATURALS brings you premium quality edible seeds, carefully sourced from trusted farms and hygienically packed.',
  },

  benefitsPage: {
    eyebrow: 'Health Benefits',
    titleFirst: 'Small seeds,',
    titleHighlight: 'big benefits',
    paragraph: 'Seeds pack fibre, protein, minerals and good fats into a spoonful. Here is what each one brings to your plate.',
    seeds: [
      {
        title: 'Pumpkin Seeds',
        image: ASSETS.categories.pumpkin,
        nutrients: 'Protein, magnesium, zinc',
        description: 'Magnesium supports normal muscle function and energy metabolism, and zinc supports the normal working of the immune system.',
        howToEat: 'Snack on a small handful, or scatter over salads and soups.',
        buttonText: 'Shop Pumpkin Seeds',
        buttonLink: '/product/pumpkin-seeds',
      },
      {
        title: 'Chia Seeds',
        image: ASSETS.categories.chia,
        nutrients: 'Fibre, plant omega-3 (ALA), calcium',
        description: 'Fibre helps keep digestion regular and makes a meal more filling. Calcium is needed to maintain normal bones.',
        howToEat: 'Soak for 20 to 30 minutes, then add to smoothies, curd or lemonade.',
        buttonText: 'Shop Chia Seeds',
        buttonLink: '/product/chia-seeds',
      },
      {
        title: 'Sunflower Seeds',
        image: ASSETS.categories.sunflower,
        nutrients: 'Vitamin E, healthy fats, selenium',
        description: 'Vitamin E and selenium help protect cells from oxidative stress. Most of the fat in these seeds is unsaturated.',
        howToEat: 'Add to poha, oats and bread dough, or dry roast with a little salt.',
        buttonText: 'Shop Sunflower Seeds',
        buttonLink: '/product/sunflower-seeds',
      },
    ],
    noteTitle: 'How much should I eat?',
    body: 'One to two tablespoons of seeds a day is a common serving. Increase slowly and drink enough water, because seeds are high in fibre.\n\nThis page is general information and not medical advice. Seeds are a food, not a treatment for any disease. If you have an allergy, are pregnant or take regular medicine, please ask your doctor first.',
    seoTitle: 'Benefits of Edible Seeds',
    seoDescription: 'What pumpkin, chia and sunflower seeds bring to your plate, how to eat them and how much to have.',
  },

  contactPage: {
    eyebrow: 'We’re here to help',
    titleFirst: 'Get in',
    titleHighlight: 'touch',
    paragraph: 'Ask us about our seeds, your order or bulk buying.',
    seoTitle: 'Contact Us',
    seoDescription: 'Questions about our seeds, your order or bulk buying? Call, WhatsApp or email SAFA NATURALS.',
  },

  recipesPage: {
    eyebrow: 'Ways to Enjoy',
    titleFirst: 'Add seeds to your',
    titleHighlight: 'daily routine',
    paragraph: 'Quick recipes with ingredients you probably already have at home.',
    seoTitle: 'Easy Seed Recipes',
    seoDescription: 'Simple smoothie, salad, yogurt and oatmeal recipes with pumpkin, chia and sunflower seeds.',
  },

  blogPage: {
    eyebrow: 'Our Blog',
    titleFirst: 'Seeds, made',
    titleHighlight: 'simple',
    paragraph: 'Short, practical guides to getting more out of your seeds.',
    seoTitle: 'Blog',
    seoDescription: 'Simple guides to eating, soaking, storing and roasting edible seeds.',
  },

  shopPage: {
    badge: '100% PURE & NATURAL • NUTRIENT RICH',
    titleFirst: 'Our Premium',
    titleHighlight: 'Edible Seeds',
    paragraph: 'Pure pumpkin, chia, sunflower and more, for daily nutrition and easy cooking.',
    trustBadges: [
      { icon: 'Leaf', label: '100% Natural' },
      { icon: 'FlaskConical', label: 'Zero Preservatives' },
      { icon: 'ShieldCheck', label: 'Premium Quality' },
      { icon: 'Truck', label: 'All-India Delivery' },
    ],
    seoTitle: 'Shop Premium Edible Seeds Online',
    seoDescription: 'Explore pumpkin, chia, sunflower and other edible seeds in 250g, 500g and 1kg packs.',
  },

  productPage: {
    highlights: [
      { icon: 'Leaf', title: '100% Pure', subtitle: 'Natural' },
      { icon: 'FlaskConical', title: 'No', subtitle: 'Preservatives' },
      { icon: 'Sprout', title: 'Farm', subtitle: 'Origin' },
      { icon: 'ShieldCheck', title: 'Premium', subtitle: 'Grade' },
    ],
    promises: [
      { icon: 'Truck', title: 'Free Shipping', subtitle: '{free shipping}' },
      { icon: 'Package', title: 'Secure Packaging', subtitle: 'Keep seeds fresh' },
      { icon: 'RotateCcw', title: 'Damage Protection', subtitle: 'Claim within 48 hours' },
    ],
  },

  moreSeedsCard: {
    image: ASSETS.categories.other,
    title: 'Other Seeds',
    paragraph: 'Need a bulk pack? Ask us.',
    buttonText: 'Contact Us',
    buttonLink: '/contact',
  },

  policyHelp: {
    title: 'Need help?',
    paragraph: 'Our team is available Monday to Saturday, 9 AM to 7 PM.',
    contactText: 'Contact page',
  },

  shippingPolicy: {
    titleFirst: 'Shipping',
    titleHighlight: 'Policy',
    paragraph: 'Where we deliver, how long it takes and what it costs.',
    policySections: [
      { heading: 'Shipping charges', body: '{shipping charges}' },
      {
        heading: 'Delivery time',
        body: '- Major cities: usually 2 to 3 business days.\n- Rest of India: usually 3 to 5 business days.\n- Remote areas, public holidays and bad weather can add extra time.',
      },
      { heading: 'Tracking', body: 'When your order is shipped, the courier tracking details appear in My Account > Orders.' },
      {
        heading: 'Your address',
        body: 'Please check your PIN code and mobile number carefully. A wrong address or an unreachable number can cause the parcel to be returned to us.',
      },
    ],
    seoTitle: 'Shipping Policy',
    seoDescription: 'Delivery times, shipping charges and tracking for SAFA NATURALS orders.',
  },

  refundPolicy: {
    titleFirst: 'Return & Refund',
    titleHighlight: 'Policy',
    paragraph: 'If something is wrong with your order, we will put it right.',
    policySections: [
      {
        heading: 'When we replace or refund',
        body: 'You get a free replacement or a full refund if:\n- The parcel or pouch arrived torn, leaking or damaged.\n- The seal was broken before delivery.\n- You received the wrong product or pack size.',
      },
      { heading: 'What we cannot take back', body: 'Our seeds are food products, so opened pouches cannot be returned for a change of mind.' },
      {
        heading: 'How to claim',
        body: 'WhatsApp or email us your order number and photos within 48 hours of delivery.\n\nOnce we have verified the claim, we send the replacement within 24 hours, or refund your original payment method within 3 to 5 business days.',
      },
    ],
    seoTitle: 'Return & Refund Policy',
    seoDescription: 'When you can get a free replacement or full refund from SAFA NATURALS, and how to claim it.',
  },

  privacyPolicy: {
    titleFirst: 'Privacy',
    titleHighlight: 'Policy',
    paragraph: 'What we collect, why we need it and how we look after it.',
    policySections: [
      {
        heading: 'Information we collect',
        body: '- Your name, mobile number, email and delivery address, so that we can deliver your order.\n- Your order history and saved addresses, if you create an account.\n- Your email address, if you subscribe to our newsletter.\n- Anything you send us through the contact form.',
      },
      {
        heading: 'How we use it',
        body: 'We use your information to process orders, deliver parcels, answer your questions and, if you subscribe, send you updates. We do not sell or rent your personal information.\n\nWe share only what is needed with the services that help us run the store, such as courier, payment, email and hosting providers.',
      },
      {
        heading: 'Payments',
        body: 'Online payments are processed by Razorpay. We do not store your card number, CVV, UPI PIN or net banking password.',
      },
      { heading: 'Cookies', body: 'We use cookies to keep you signed in and to remember your cart. Your wishlist is saved in your own browser.' },
      {
        heading: 'Your choices',
        body: 'You can ask us to show, correct or delete the personal information we hold about you. Contact us using the details below.',
      },
    ],
    seoTitle: 'Privacy Policy',
    seoDescription: 'What personal information SAFA NATURALS collects, why we need it and how it is protected.',
  },

  terms: {
    titleFirst: 'Terms &',
    titleHighlight: 'Conditions',
    paragraph: 'The terms that apply when you use this website or place an order.',
    policySections: [
      {
        heading: 'Using this website',
        body: 'By visiting this website or placing an order with SAFA NATURALS, you agree to these terms. If you do not agree with them, please contact us before you order.',
      },
      {
        heading: 'Prices',
        body: 'All prices are in Indian Rupees (₹) and include applicable taxes. Prices can change, but the price shown at checkout is the price you pay for that order.',
      },
      {
        heading: 'Orders',
        body: 'Orders depend on stock being available. If we cannot fulfil an order you have paid for, we will tell you and refund you in full.',
      },
      {
        heading: 'Product information',
        body: 'Seeds are a natural product, so colour and size can vary a little from the photos. Always read the pouch label for ingredients, allergens and the best-before date. Information on this website is general and is not medical advice.',
      },
      { heading: 'Shipping, returns and refunds', body: 'Our Shipping Policy and our Return & Refund Policy are part of these terms.' },
      { heading: 'Your account', body: 'Keep your password private and tell us if you think someone else is using your account.' },
    ],
    seoTitle: 'Terms & Conditions',
    seoDescription: 'The terms that apply when you use the SAFA NATURALS website or place an order.',
  },

  notFoundPage: {
    eyebrow: 'Error 404',
    titleFirst: 'Page',
    titleHighlight: 'not found',
    paragraph: 'This page has moved or does not exist.',
    buttonText: 'Shop all seeds',
    buttonLink: '/shop',
  },

  seo: {
    homeTitle: 'SAFA NATURALS — Premium Pumpkin, Chia & Sunflower Seeds',
    homeDescription:
      'Buy premium edible seeds online from SAFA NATURALS. Pure pumpkin, chia and sunflower seeds in 250g, 500g and 1kg packs, delivered across India.',
    shareTitle: 'SAFA NATURALS — Premium Edible Seeds',
    shareDescription:
      'Premium pumpkin, chia and sunflower seeds from SAFA NATURALS. Pure, nutrient-rich edible seeds for daily nutrition, delivered across India.',
    keywords: 'SAFA NATURALS, edible seeds, pumpkin seeds, chia seeds, sunflower seeds, buy seeds online India',
  },
}

export type SiteContent = typeof SITE_DEFAULTS
export type SiteSectionKey = keyof SiteContent
export const SITE_SECTION_KEYS = Object.keys(SITE_DEFAULTS) as SiteSectionKey[]

export function mergeSiteContent(stored: Record<string, unknown>): SiteContent {
  return Object.fromEntries(SITE_SECTION_KEYS.map((key) => [key, sanitizeLike(stored[key], SITE_DEFAULTS[key])])) as SiteContent
}

/** One-line postal address made from the contact details. */
export const contactAddress = (c: SiteContent['contact']) => `${c.city} ${c.pinCode} (${c.district}), ${c.state}, India`

export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

export function socialLinks(c: SiteContent['contact']) {
  return (
    [
      { name: 'Instagram', href: c.instagramLink },
      { name: 'Facebook', href: c.facebookLink },
      { name: 'YouTube', href: c.youtubeLink },
    ] as const
  ).filter((link) => link.href)
}
