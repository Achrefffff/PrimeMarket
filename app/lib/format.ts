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
