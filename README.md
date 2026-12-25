# SAFA NATURALS

Online store for SAFA NATURALS: premium edible seeds (pumpkin, chia, sunflower and more), delivered across India.

- **Phone / WhatsApp:** +91 70004 34523
- **Email:** safanaturals.in@gmail.com
- **Address:** Jirapur 465691 (Rajgarh), Madhya Pradesh, India

## The website

Customers can browse seeds, apply coupons, pay online or by Cash on Delivery, and track orders. The admin panel at `/admin` controls products, stock, categories, prices, delivery fee, coupons, hero banners, home page sections, announcements, FAQs, reviews and newsletter subscribers.

## Development

Built with Next.js 16 (App Router), TypeScript, Supabase, Razorpay, Brevo, ImageKit, Shiprocket and Tailwind CSS.

```bash
npm install
npm run dev      # http://localhost:3000
```

- **Environment:** copy `.env.example` to `.env` and fill it in. Never commit real keys.
- **Database and images:** `npm run db:setup` creates the tables in the Supabase project of `DATABASE_URL`, uploads `public/images/safa` to ImageKit and adds the starting products and texts. It can be run again safely: existing content is never changed. Do not point it at the database of another store.
- **Payments:** Cash on Delivery only until the Razorpay keys are set.
- **Shipping:** Admin > Orders books the courier through Shiprocket (keys in `.env`, `SHIPROCKET_PICKUP_LOCATION` is the address nickname in Shiprocket). Status updates arrive at `/api/webhooks/courier`.
- **Emails:** Brevo sends the sign-up codes and order emails. The address for new orders is set in Admin > Email Settings (default: `ADMIN_EMAIL`).
- **Without a database** the storefront shows the built-in catalogue from `src/constants/fallbackProducts.ts`. Sign-in, orders and the admin panel need the database.

## Sign-in

- Customers register with name, email and password. Passwords are stored as scrypt hashes, sessions are signed JWT cookies (`AUTH_SECRET`).
- The first login at `/admin` with `ADMIN_EMAIL` and `ADMIN_PASSWORD` creates the admin account. Later the password is changed in Admin > My Account, not in `.env`.
- Forgotten admin password: delete the admin row in the Supabase table `users`, set `ADMIN_PASSWORD` and log in again.

## Changing the website

| What to change | Where |
|---|---|
| Home page | Admin > Home Customization, Hero Slides |
| Logo, contact details, menu, footer, page texts, policies, Google texts, buttons and labels | Admin > Website Pages |
| Recipes and articles | Admin > Recipes, Blog |
| Products, prices, stock, categories, delivery fee | Admin > Products, Categories, Delivery Settings |

The form for a new text comes from its default: add the field to `src/lib/siteContent.ts` or `src/lib/homeContent.ts`. A new small label is written as `tx('Text')` and listed in `src/constants/uiTexts.ts`.
