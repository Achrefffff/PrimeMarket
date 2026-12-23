import {
  AnalyticsEvent,
  type StorefrontAnalytics,
} from '@shopify/hydrogen';
import {useCartAnalytics} from '@shopify/hydrogen/react';
import {useEffect} from 'react';
import {useLocation} from 'react-router';

export {AnalyticsEvent};

let bus: StorefrontAnalytics | null = null;

export function getAnalytics(): StorefrontAnalytics | null {
  if (typeof window === 'undefined') return null;
  bus ??= window.Shopify?.analytics ?? null;
  return bus;
}

/**
 * Composant client léger monté dans root.tsx :
 * - Suit automatiquement les deltas du panier via useCartAnalytics()
 * - Publie PAGE_VIEWED à chaque navigation client
 */
export function AnalyticsTracker() {
  const location = useLocation();
  useCartAnalytics();

  useEffect(() => {
    const analytics = getAnalytics();
    if (!analytics) return;
    analytics.publish(AnalyticsEvent.PAGE_VIEWED, {
      url: window.location.href,
    });
  }, [location.pathname, location.search]);

  return null;
}
