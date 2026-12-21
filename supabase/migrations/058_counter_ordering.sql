-- Counter ordering: staff take orders for customers on a device at the
-- counter (e.g. an iPad opening the restaurant's QR link), instead of
-- customers ordering on their own phones. First user: Bendito.
--
-- When restaurants.counter_ordering is true, order-web:
--   * makes the phone optional at checkout (the name is still required);
--   * after confirming, stays on the confirmation screen with a
--     "Nueva orden" button that returns to the menu in the same tab, instead
--     of moving on to the order tracker.
-- create-web-order already treats the phone as optional, so the money path is
-- unchanged. Standalone restaurants only: food-court storefronts ignore it.
--
-- Numbered 058 because 051–057 are reserved by plans/payments-phase-2.md.
-- Additive: the column defaults to false, so every existing restaurant keeps
-- today's behaviour.

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS counter_ordering boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.restaurants.counter_ordering IS
  'Staff order for customers at the counter: phone optional, confirmation returns to the menu (order-web).';

-- Same function as live (035_security_hardening), plus counter_ordering in
-- the restaurant branch. CREATE OR REPLACE keeps the existing grants.
CREATE OR REPLACE FUNCTION public.get_public_storefront(p_slug text DEFAULT NULL::text, p_table_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_table tables%ROWTYPE;
  v_restaurant_id uuid;
  v_food_court_id uuid;
  result jsonb;
BEGIN
  IF p_table_token IS NOT NULL THEN
    SELECT * INTO v_table FROM tables WHERE qr_token = p_table_token AND is_active = true;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('error', 'table_not_found');
    END IF;
    v_restaurant_id := v_table.restaurant_id;
    v_food_court_id := v_table.food_court_id;
  ELSIF p_slug IS NOT NULL THEN
    SELECT id INTO v_restaurant_id FROM restaurants WHERE slug = p_slug AND is_active = true;
    IF v_restaurant_id IS NULL THEN
      SELECT id INTO v_food_court_id FROM food_courts WHERE slug = p_slug;
    END IF;
  END IF;

  IF v_restaurant_id IS NULL AND v_food_court_id IS NULL THEN
    RETURN jsonb_build_object('error', 'not_found');
  END IF;

  IF v_restaurant_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'type', 'restaurant',
      'restaurant', jsonb_build_object(
        'id', r.id, 'slug', r.slug, 'name', r.name,
        'is_open', r.is_open, 'tax_rate', r.tax_rate, 'currency', r.currency,
        'logo_url', r.logo_url, 'welcome_bg_url', r.welcome_bg_url, 'slogan', r.slogan,
        'counter_ordering', r.counter_ordering
      ),
      'table_id', v_table.id,
      'table_label', v_table.label,
      'table_allows_manual_number', COALESCE(v_table.allows_manual_number, false),
      'zones', (
        SELECT COALESCE(jsonb_agg(jsonb_build_object(
          'id', t.id, 'label', t.label, 'allows_manual_number', t.allows_manual_number
        ) ORDER BY t.label), '[]'::jsonb)
        FROM tables t WHERE t.restaurant_id = r.id AND t.is_active = true
      )
    ) INTO result
    FROM restaurants r WHERE r.id = v_restaurant_id;
  ELSE
    SELECT jsonb_build_object(
      'type', 'food_court',
      'food_court', jsonb_build_object(
        'id', fc.id, 'slug', fc.slug, 'name', fc.name, 'address', fc.address,
        'welcome_bg_url', fc.welcome_bg_url, 'slogan', fc.slogan
      ),
      'restaurants', (
        SELECT jsonb_agg(jsonb_build_object(
          'id', r.id, 'slug', r.slug, 'name', r.name, 'is_open', r.is_open, 'tax_rate', r.tax_rate,
          'logo_url', r.logo_url
        ) ORDER BY r.name)
        FROM restaurants r WHERE r.food_court_id = fc.id AND r.is_active = true
      ),
      'table_id', v_table.id,
      'table_label', v_table.label,
      'table_allows_manual_number', COALESCE(v_table.allows_manual_number, false),
      'zones', (
        SELECT COALESCE(jsonb_agg(jsonb_build_object(
          'id', t.id, 'label', t.label, 'allows_manual_number', t.allows_manual_number
        ) ORDER BY t.label), '[]'::jsonb)
        FROM tables t WHERE t.food_court_id = fc.id AND t.is_active = true
      )
    ) INTO result
    FROM food_courts fc WHERE fc.id = v_food_court_id;
  END IF;

  RETURN result;
END;
$function$;
