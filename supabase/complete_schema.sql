-- ==============================================================================
-- SAFA NATURALS — Complete Supabase Database Schema & Initial Catalog Seed
-- Run this script in your Supabase SQL Editor (SQL Editor -> New Query -> Run)
-- ==============================================================================

-- Enable UUID & Crypto extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. USERS, PROFILES & AUTH AUXILIARY TABLES
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  phone TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT,
  email TEXT UNIQUE,
  password_hash TEXT,
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.auth_signup_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  encrypted_password TEXT NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  attempts INT DEFAULT 0,
  verified BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.auth_login_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  attempts INT DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL,
  token VARCHAR(64) UNIQUE NOT NULL,
  used BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line_1 TEXT NOT NULL,
  address_line_2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 2. CATEGORIES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url TEXT,
  badge_text TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 3. PRODUCTS, VARIANTS, IMAGES, SPECS & FAQS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  short_description TEXT,
  description TEXT,
  featured_image_url TEXT,
  average_rating NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  seo_title TEXT,
  seo_description TEXT,
  use_global_faqs BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_name TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  original_price NUMERIC(10,2),
  stock_quantity INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.product_information (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.product_faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.global_faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 4. REVIEWS & RATINGS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger to auto-sync product ratings
CREATE OR REPLACE FUNCTION update_product_rating_stats()
RETURNS TRIGGER AS $$
DECLARE
  target_product_id UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_product_id := OLD.product_id;
  ELSE
    target_product_id := NEW.product_id;
  END IF;

  UPDATE products
  SET 
    average_rating = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 1)
      FROM reviews
      WHERE product_id = target_product_id AND is_approved = true
    ), 0.00),
    review_count = (
      SELECT COUNT(*)
      FROM reviews
      WHERE product_id = target_product_id AND is_approved = true
    )
  WHERE id = target_product_id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_product_rating_stats ON public.reviews;
CREATE TRIGGER trigger_update_product_rating_stats
AFTER INSERT OR UPDATE OR DELETE ON public.reviews
FOR EACH ROW
EXECUTE FUNCTION update_product_rating_stats();

-- ==============================================================================
-- 5. SHOPPING CART & ORDERS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID,
  address_id UUID,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipping_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method TEXT DEFAULT 'online',
  coupon_code TEXT,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  shipping_address JSONB,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  paid_at TIMESTAMPTZ,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variant_name TEXT NOT NULL,
  price_at_purchase NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL,
  line_total NUMERIC(10,2) NOT NULL
);

-- ==============================================================================
-- 6. MARKETING, HERO SLIDES, ANNOUNCEMENTS & INQUIRIES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.hero_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT,
  subtitle TEXT,
  image_url TEXT NOT NULL,
  image_mobile_url TEXT,
  button_text TEXT DEFAULT 'Shop Now',
  button_link TEXT DEFAULT '/shop',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  message TEXT NOT NULL,
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.delivery_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  free_shipping_threshold NUMERIC(10,2) NOT NULL DEFAULT 500,
  default_shipping_fee NUMERIC(10,2) NOT NULL DEFAULT 50,
  is_cod_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- 7. INDEXES FOR HIGH PERFORMANCE
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_auth_signup_otps_email ON public.auth_signup_otps(email);
CREATE INDEX IF NOT EXISTS idx_auth_login_otps_email ON public.auth_login_otps(email);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON public.password_reset_tokens(token);

-- ==============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_signup_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_login_otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_information ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Categories" ON public.categories;
CREATE POLICY "Public Read Categories" ON public.categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Products" ON public.products;
CREATE POLICY "Public Read Products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Product Variants" ON public.product_variants;
CREATE POLICY "Public Read Product Variants" ON public.product_variants FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Product Images" ON public.product_images;
CREATE POLICY "Public Read Product Images" ON public.product_images FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Product Information" ON public.product_information;
CREATE POLICY "Public Read Product Information" ON public.product_information FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Product FAQs" ON public.product_faqs;
CREATE POLICY "Public Read Product FAQs" ON public.product_faqs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Global FAQs" ON public.global_faqs;
CREATE POLICY "Public Read Global FAQs" ON public.global_faqs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Reviews" ON public.reviews;
CREATE POLICY "Public Read Reviews" ON public.reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Hero Slides" ON public.hero_slides;
CREATE POLICY "Public Read Hero Slides" ON public.hero_slides FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Announcements" ON public.announcements;
CREATE POLICY "Public Read Announcements" ON public.announcements FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Delivery Settings" ON public.delivery_settings;
CREATE POLICY "Public Read Delivery Settings" ON public.delivery_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service Role Full Access Users" ON public.users;
CREATE POLICY "Service Role Full Access Users" ON public.users FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Profiles" ON public.profiles;
CREATE POLICY "Service Role Full Access Profiles" ON public.profiles FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Addresses" ON public.addresses;
CREATE POLICY "Service Role Full Access Addresses" ON public.addresses FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Categories" ON public.categories;
CREATE POLICY "Service Role Full Access Categories" ON public.categories FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Products" ON public.products;
CREATE POLICY "Service Role Full Access Products" ON public.products FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Variants" ON public.product_variants;
CREATE POLICY "Service Role Full Access Variants" ON public.product_variants FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Images" ON public.product_images;
CREATE POLICY "Service Role Full Access Images" ON public.product_images FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Info" ON public.product_information;
CREATE POLICY "Service Role Full Access Info" ON public.product_information FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access FAQs" ON public.product_faqs;
CREATE POLICY "Service Role Full Access FAQs" ON public.product_faqs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Global FAQs" ON public.global_faqs;
CREATE POLICY "Service Role Full Access Global FAQs" ON public.global_faqs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Reviews" ON public.reviews;
CREATE POLICY "Service Role Full Access Reviews" ON public.reviews FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Cart" ON public.cart_items;
CREATE POLICY "Service Role Full Access Cart" ON public.cart_items FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Orders" ON public.orders;
CREATE POLICY "Service Role Full Access Orders" ON public.orders FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Order Items" ON public.order_items;
CREATE POLICY "Service Role Full Access Order Items" ON public.order_items FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Hero Slides" ON public.hero_slides;
CREATE POLICY "Service Role Full Access Hero Slides" ON public.hero_slides FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Announcements" ON public.announcements;
CREATE POLICY "Service Role Full Access Announcements" ON public.announcements FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Inquiries" ON public.inquiries;
CREATE POLICY "Service Role Full Access Inquiries" ON public.inquiries FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service Role Full Access Delivery" ON public.delivery_settings;
CREATE POLICY "Service Role Full Access Delivery" ON public.delivery_settings FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ==============================================================================
-- 9. INITIAL SEED DATA (SAFA Naturals: 4 categories, 3 products)
-- Safe to run again: existing rows are never deleted or overwritten.
-- ==============================================================================

-- 9.1 Categories
INSERT INTO public.categories (name, slug, description, image_url, is_active)
VALUES
  ('Pumpkin Seeds', 'pumpkin-seeds', 'Raw, green and crunchy shelled pumpkin seeds.', '/images/safa/category-pumpkin.webp', true),
  ('Chia Seeds', 'chia-seeds', 'Tiny seeds that soak up liquid and add fibre to any meal.', '/images/safa/category-chia.webp', true),
  ('Sunflower Seeds', 'sunflower-seeds', 'Mild, nutty shelled sunflower seeds for snacking and cooking.', '/images/safa/category-sunflower.webp', true),
  ('Other Seeds', 'other-seeds', 'More wholesome edible seeds and mixes.', '/images/safa/category-other.webp', true)
ON CONFLICT (slug) DO NOTHING;

-- 9.2 Products
INSERT INTO public.products (category_id, name, slug, short_description, description, featured_image_url, is_active, is_featured, use_global_faqs)
VALUES
  ((SELECT id FROM public.categories WHERE slug = 'pumpkin-seeds'), 'Pumpkin Seeds', 'pumpkin-seeds', 'Raw, shelled green pumpkin seeds with a mild, nutty crunch. Ready to snack on or sprinkle over any meal.', 'Our pumpkin seeds are shelled, green and naturally crunchy, with nothing added.

Pumpkin seeds are a natural source of protein, magnesium and zinc. Eat a small handful as a snack, lightly roast them with salt, or add them to salads, oats, smoothies and laddoos.', '/images/safa/product-pumpkin.webp', true, true, false),
  ((SELECT id FROM public.categories WHERE slug = 'chia-seeds'), 'Chia Seeds', 'chia-seeds', 'Tiny, versatile chia seeds that thicken into a gel when soaked. Great for puddings, smoothies and drinks.', 'Clean, premium quality chia seeds with a neutral taste that goes with almost everything.

Chia seeds are a natural source of fibre and plant-based omega-3 (ALA). Soak them in water, milk or curd until they swell, then add them to smoothies, puddings, lemonade or breakfast bowls.', '/images/safa/product-chia.webp', true, true, false),
  ((SELECT id FROM public.categories WHERE slug = 'sunflower-seeds'), 'Sunflower Seeds', 'sunflower-seeds', 'Shelled sunflower seeds with a soft bite and gentle nutty flavour. An easy everyday topping.', 'Shelled, raw sunflower seeds that are ready to use straight from the pouch.

Sunflower seeds are a natural source of vitamin E and healthy fats. Toss them into salads, poha, oats and yogurt, bake them into bread, or dry roast them for a quick snack.', '/images/safa/product-sunflower.webp', true, true, false)
ON CONFLICT (slug) DO NOTHING;

-- 9.3 Pack sizes and prices
INSERT INTO public.product_variants (product_id, variant_name, price, original_price, stock_quantity, is_active)
SELECT p.id, v.variant_name, v.price, v.original_price, v.stock_quantity, v.is_active
FROM (
  VALUES
  ('pumpkin-seeds', '250g', 249, 299, 50, true),
  ('pumpkin-seeds', '500g', 479, 579, 50, true),
  ('pumpkin-seeds', '1kg', 929, 1129, 50, true),
  ('chia-seeds', '250g', 299, 349, 50, true),
  ('chia-seeds', '500g', 569, 669, 50, true),
  ('chia-seeds', '1kg', 1099, 1299, 50, true),
  ('sunflower-seeds', '250g', 199, 249, 50, true),
  ('sunflower-seeds', '500g', 379, 479, 50, true),
  ('sunflower-seeds', '1kg', 729, 929, 50, true)
) AS v(slug, variant_name, price, original_price, stock_quantity, is_active)
JOIN public.products p ON p.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.product_variants x WHERE x.product_id = p.id);

-- 9.4 Gallery images
INSERT INTO public.product_images (product_id, image_url, sort_order)
SELECT p.id, v.image_url, v.sort_order
FROM (
  VALUES
  ('pumpkin-seeds', '/images/safa/product-pumpkin.webp', 0),
  ('pumpkin-seeds', '/images/safa/category-pumpkin.webp', 1),
  ('chia-seeds', '/images/safa/product-chia.webp', 0),
  ('chia-seeds', '/images/safa/category-chia.webp', 1),
  ('sunflower-seeds', '/images/safa/product-sunflower.webp', 0),
  ('sunflower-seeds', '/images/safa/category-sunflower.webp', 1)
) AS v(slug, image_url, sort_order)
JOIN public.products p ON p.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.product_images x WHERE x.product_id = p.id);

-- 9.5 Product information
INSERT INTO public.product_information (product_id, label, value, display_order)
SELECT p.id, v.label, v.value, v.display_order
FROM (
  VALUES
  ('pumpkin-seeds', 'Type', 'Raw & Natural', 1),
  ('pumpkin-seeds', 'Ingredients', '100% pumpkin seeds', 2),
  ('pumpkin-seeds', 'Pack Sizes', '250g, 500g, 1kg', 3),
  ('pumpkin-seeds', 'Storage', 'Keep in an airtight jar in a cool, dry place', 4),
  ('chia-seeds', 'Type', 'Premium Quality', 1),
  ('chia-seeds', 'Ingredients', '100% chia seeds', 2),
  ('chia-seeds', 'Pack Sizes', '250g, 500g, 1kg', 3),
  ('chia-seeds', 'Storage', 'Keep in an airtight jar in a cool, dry place', 4),
  ('sunflower-seeds', 'Type', 'Raw & Natural', 1),
  ('sunflower-seeds', 'Ingredients', '100% sunflower seeds', 2),
  ('sunflower-seeds', 'Pack Sizes', '250g, 500g, 1kg', 3),
  ('sunflower-seeds', 'Storage', 'Keep in an airtight jar in a cool, dry place', 4)
) AS v(slug, label, value, display_order)
JOIN public.products p ON p.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.product_information x WHERE x.product_id = p.id);

-- 9.6 Product FAQs
INSERT INTO public.product_faqs (product_id, question, answer, display_order)
SELECT p.id, v.question, v.answer, v.display_order
FROM (
  VALUES
  ('pumpkin-seeds', 'Are these pumpkin seeds roasted or salted?', 'No. They are raw and unsalted. You can dry roast them on a low flame for a few minutes if you like extra crunch.', 1),
  ('pumpkin-seeds', 'Do I need to peel them?', 'No. They are already shelled and ready to eat.', 2),
  ('pumpkin-seeds', 'How should I store them?', 'Close the pouch tightly or move the seeds to an airtight jar. Keep it in a cool, dry place and always use a dry spoon.', 3),
  ('chia-seeds', 'Do I have to soak chia seeds?', 'We recommend it. Soak 1 tablespoon in about 10 tablespoons of liquid for at least 20 to 30 minutes. They absorb a lot of water, so avoid eating them dry by the spoonful.', 1),
  ('chia-seeds', 'Are chia seeds and sabja (basil) seeds the same?', 'No. They look similar but come from different plants. Sabja swells within minutes, while chia takes longer to soak.', 2),
  ('chia-seeds', 'How should I store them?', 'Close the pouch tightly or move the seeds to an airtight jar. Keep it in a cool, dry place and always use a dry spoon.', 3),
  ('sunflower-seeds', 'Are they already shelled?', 'Yes. The outer black and white shell is removed, so they are ready to eat.', 1),
  ('sunflower-seeds', 'Can I use them in cooking?', 'Yes. Add them to breads, chutneys, salads and breakfast bowls, or dry roast them on a low flame.', 2),
  ('sunflower-seeds', 'How should I store them?', 'Close the pouch tightly or move the seeds to an airtight jar. Keep it in a cool, dry place and always use a dry spoon.', 3)
) AS v(slug, question, answer, display_order)
JOIN public.products p ON p.slug = v.slug
WHERE NOT EXISTS (SELECT 1 FROM public.product_faqs x WHERE x.product_id = p.id);

-- 9.7 Hero slide (text after "|" is shown in gold)
INSERT INTO public.hero_slides (image_url, image_mobile_url, title, subtitle, button_text, button_link, display_order, is_active)
SELECT '/images/safa/hero-desktop.webp', '/images/safa/hero-mobile.webp', 'Nature''s Superfoods | for a Healthier You',
  'Pure, nutrient-rich pumpkin, chia, sunflower and more — wholesome seeds for daily nutrition, energy and long-term wellness.', 'Shop Now', '/shop', 0, true
WHERE NOT EXISTS (SELECT 1 FROM public.hero_slides);

-- 9.8 Global FAQs
INSERT INTO public.global_faqs (question, answer, display_order, is_active)
SELECT v.question, v.answer, v.display_order, true
FROM (
  VALUES
  ('Is anything added to the seeds?', 'No. Our pumpkin, chia and sunflower seeds have no added salt, colour or preservatives.', 0),
  ('How fast do you deliver?', 'Usually 2 to 3 business days in major cities and 3 to 5 business days in the rest of India.', 1),
  ('What payment options do you accept?', 'UPI, debit and credit cards and net banking through our secure checkout. The options available for your order are shown at checkout.', 2),
  ('What if my order arrives damaged or wrong?', 'WhatsApp or email us photos within 48 hours of delivery and we will send a free replacement or give you a full refund.', 3)
) AS v(question, answer, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.global_faqs);

-- 9.9 Announcement bar and delivery settings
INSERT INTO public.announcements (message, is_active)
SELECT '100% Natural & Pure | Free Shipping on Orders Above ₹499 | Secure & Safe Checkout', true
WHERE NOT EXISTS (SELECT 1 FROM public.announcements);

INSERT INTO public.delivery_settings (free_shipping_threshold, default_shipping_fee, is_cod_enabled)
SELECT 499, 50, true
WHERE NOT EXISTS (SELECT 1 FROM public.delivery_settings);

-- ==============================================================================
-- Coupons
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,                       -- always stored UPPERCASE
  description TEXT,                                -- shown to the customer, e.g. "10% off your first order"
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
  max_discount NUMERIC(10,2) CHECK (max_discount IS NULL OR max_discount > 0),  -- cap for percent coupons
  min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),            -- total redemptions, NULL = unlimited
  per_customer_limit INTEGER CHECK (per_customer_limit IS NULL OR per_customer_limit > 0),
  is_public BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Codes are looked up only by the server (service role), so customers cannot list or guess them.
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service Role Full Access Coupons" ON public.coupons;
CREATE POLICY "Service Role Full Access Coupons" ON public.coupons FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_orders_coupon_code ON public.orders(coupon_code) WHERE coupon_code IS NOT NULL;

-- ==============================================================================
-- Newsletter subscribers
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,                 -- stored lowercase
  source TEXT NOT NULL DEFAULT 'footer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service Role Full Access Newsletter" ON public.newsletter_subscribers;
CREATE POLICY "Service Role Full Access Newsletter" ON public.newsletter_subscribers FOR ALL TO service_role USING (true) WITH CHECK (true);


-- ==============================================================================
-- Homepage reels (max 10, managed in /admin/reels)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.reels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_url TEXT NOT NULL,                    -- ImageKit video URL
  caption TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_reels_order ON public.reels(display_order, created_at);

ALTER TABLE public.reels ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public Read Active Reels" ON public.reels;
CREATE POLICY "Public Read Active Reels" ON public.reels FOR SELECT USING (is_active = true);
DROP POLICY IF EXISTS "Service Role Full Access Reels" ON public.reels;
CREATE POLICY "Service Role Full Access Reels" ON public.reels FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Optional icon per global FAQ (Admin > Global FAQs)
ALTER TABLE public.global_faqs ADD COLUMN IF NOT EXISTS icon TEXT;
