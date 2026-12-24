import {formatMoney, type MoneyV2} from '@shopify/hydrogen';

const DEFAULT_LOCALE = 'fr-FR';

export function formatPrice(
  money: MoneyV2 | null | undefined,
  locale = DEFAULT_LOCALE,
): string {
  if (!money) return '';
  return formatMoney(money, {locale}).toString();
}

export function formatPriceRange(
  min: MoneyV2,
  max: MoneyV2,
  locale = DEFAULT_LOCALE,
): string {
  if (min.amount === max.amount && min.currencyCode === max.currencyCode) {
    return formatMoney(min, {locale}).toString();
  }
  return `À partir de ${formatMoney(min, {locale}).toString()}`;
}

/**
 * Génère une URL optimisée Shopify CDN avec redimensionnement largeur.
 */
export function shopifyImageUrl(url: string, width: number): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('cdn.shopify.com')) {
      parsed.searchParams.set('width', String(width));
      return parsed.toString();
    }
    return url;
  } catch {
    return url;
  }
}

export function shopifyImageSrcSet(
  url: string,
  widths: number[] = [320, 480, 640, 960, 1280],
): string {
  return widths.map((w) => `${shopifyImageUrl(url, w)} ${w}w`).join(', ');
}

/**
 * Nettoie les noms de marques importés (retire les identifiants numériques type "(7631167827956975368)").
 */
export function cleanVendor(vendor: string | null | undefined): string | null {
  if (!vendor) return null;
  const cleaned = vendor.replace(/\s*\(\d+\)\s*$/, '').trim();
  if (!cleaned || cleaned.toLowerCase() === 'prime market') return null;
  return cleaned;
}

const FRENCH_POLICY_TITLES: Record<string, string> = {
  'privacy-policy': 'Politique de confidentialité',
  'refund-policy': 'Politique de remboursement',
  'shipping-policy': 'Politique d’expédition',
  'terms-of-service': 'Conditions générales de vente',
};

export function formatPolicyTitle(handle: string, fallbackTitle: string): string {
  return FRENCH_POLICY_TITLES[handle] ?? fallbackTitle;
}

const FRENCH_PICKUP_TIMES: Record<string, string> = {
  'usually ready in 1 hour': 'Généralement prêt en 1 heure',
  'usually ready in 2 hours': 'Généralement prêt en 2 heures',
  'usually ready in 4 hours': 'Généralement prêt en 4 heures',
  'usually ready in 24 hours': 'Généralement prêt en 24 heures',
  'usually ready in 2-4 days': 'Généralement prêt sous 2 à 4 jours',
  'usually ready in 5+ days': 'Généralement prêt sous 5 jours ou plus',
};

export function formatPickupTime(
  pickUpTime: string | null | undefined,
): string {
  if (!pickUpTime) return '';
  const key = pickUpTime.trim().toLowerCase();
  return FRENCH_PICKUP_TIMES[key] ?? pickUpTime;
}
