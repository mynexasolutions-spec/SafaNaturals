-- Order of the products on the website, set in Admin > Products.
-- A new product has no position yet, so it comes after all the others.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS display_order INTEGER;

-- Start from the order the shop shows today (by name).
UPDATE public.products p SET display_order = o.position
  FROM (SELECT id, row_number() OVER (ORDER BY name) - 1 AS position FROM public.products) o
  WHERE p.id = o.id AND NOT EXISTS (SELECT 1 FROM public.products WHERE display_order IS NOT NULL);

NOTIFY pgrst, 'reload schema';
