# SAFA NATURALS

Online store for SAFA NATURALS: premium edible seeds (pumpkin, chia, sunflower and more), delivered across India.

- **Phone / WhatsApp:** +91 70004 34523
- **Email:** safanaturals.in@gmail.com
- **Address:** Jirapur 465691 (Rajgarh), Madhya Pradesh, India

## The website

Customers can browse seeds, apply coupons, pay online or by Cash on Delivery, and track orders. The admin panel at `/admin` controls products, stock, categories, prices, delivery fee, coupons, hero banners, home page sections, announcements, FAQs, reviews and newsletter subscribers.

## Development

Built with Next.js 16 (App Router), TypeScript, Supabase, Razorpay, Brevo, ImageKit, iThink Logistics and Tailwind CSS.

```bash
npm install
npm run dev      # http://localhost:3000
```

- **Environment:** copy `.env.example` to `.env.local` and fill it in. Never commit real keys. Set a strong `ADMIN_PASSWORD` before going live.
- **Database:** run `supabase/complete_schema.sql` in a **new** Supabase project. Do not point this site at the database of another store.
- **Without a database** the storefront shows the built-in catalogue from `src/constants/fallbackProducts.ts`. Sign-in, orders and the admin panel need the database.

| What to change | Where |
|---|---|
| Phone, email, address, social links | `src/lib/seo.ts` |
| Recipes and blog posts | `src/constants/journal.ts` |
| Built-in images | `public/images/safa` |
| Home page text and sections | Admin > Home Customization |
