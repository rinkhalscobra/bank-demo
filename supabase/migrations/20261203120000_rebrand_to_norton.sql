BEGIN;

ALTER TABLE public.site_branding
  ALTER COLUMN brand_name SET DEFAULT 'Norton',
  ALTER COLUMN brand_keyword SET DEFAULT 'Norton',
  ALTER COLUMN navbar_logo_url SET DEFAULT '/norton.svg',
  ALTER COLUMN footer_logo_url SET DEFAULT '/norton.svg';

UPDATE public.site_branding
SET brand_name = 'Norton', brand_keyword = 'Norton',
    -- Preserve custom CRM uploads while replacing retired built-in artwork.
    navbar_logo_url = CASE
      WHEN nullif(btrim(navbar_logo_url), '') IS NULL
        OR navbar_logo_url ~* '(^|/)(lloyds-bank|vtb-capital|bankera)\.svg([?#].*)?$'
      THEN '/norton.svg' ELSE navbar_logo_url END,
    footer_logo_url = CASE
      WHEN nullif(btrim(footer_logo_url), '') IS NULL
        OR footer_logo_url ~* '(^|/)(lloyds-bank|vtb-capital|bankera)\.svg([?#].*)?$'
      THEN '/norton.svg' ELSE footer_logo_url END,
    favicon_ico_url = '/favicon.ico?v=norton-20261203',
    favicon_16_url = '/favicon-16x16.png?v=norton-20261203',
    favicon_32_url = '/favicon-32x32.png?v=norton-20261203',
    apple_touch_icon_url = '/apple-touch-icon.png?v=norton-20261203',
    favicon_192_url = '/android-chrome-192x192.png?v=norton-20261203',
    favicon_512_url = '/android-chrome-512x512.png?v=norton-20261203',
    license = '', institutional_title = 'Norton', institutional_description = '',
    depositor_protection_title = '', depositor_protection_description = '',
    updated_at = now()
WHERE id = 'default';

NOTIFY pgrst, 'reload schema';
COMMIT;
