BEGIN;

ALTER TABLE public.site_branding
  ALTER COLUMN brand_name SET DEFAULT 'LLOYDS Bank',
  ALTER COLUMN brand_keyword SET DEFAULT 'LLOYDS Bank',
  ALTER COLUMN navbar_logo_url SET DEFAULT '/lloyds-bank.svg',
  ALTER COLUMN footer_logo_url SET DEFAULT '/lloyds-bank.svg';

UPDATE public.site_branding
SET brand_name = 'LLOYDS Bank',
    brand_keyword = 'LLOYDS Bank',
    navbar_logo_url = '/lloyds-bank.svg',
    footer_logo_url = '/lloyds-bank.svg',
    favicon_ico_url = '/favicon.ico',
    favicon_16_url = '/favicon-16x16.png',
    favicon_32_url = '/favicon-32x32.png',
    apple_touch_icon_url = '/apple-touch-icon.png',
    favicon_192_url = '/android-chrome-192x192.png',
    favicon_512_url = '/android-chrome-512x512.png',
    institutional_title = regexp_replace(institutional_title, 'VTB\s+Capital|VTB|BetaShares', 'LLOYDS Bank', 'gi'),
    institutional_description = regexp_replace(institutional_description, 'VTB\s+Capital|VTB|BetaShares', 'LLOYDS Bank', 'gi'),
    depositor_protection_title = regexp_replace(depositor_protection_title, 'VTB\s+Capital|VTB|BetaShares', 'LLOYDS Bank', 'gi'),
    depositor_protection_description = regexp_replace(depositor_protection_description, 'VTB\s+Capital|VTB|BetaShares', 'LLOYDS Bank', 'gi'),
    updated_at = now()
WHERE id = 'default';

COMMIT;
