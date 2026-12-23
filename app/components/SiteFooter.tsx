import {getStandardRoute} from '@shopify/hydrogen';
import {Link} from 'react-router';
import {formatPolicyTitle} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';
import {STORE_CONFIG} from '~/lib/store-config';
import type {NavCollection} from './SiteHeader';

export interface FooterPolicy {
  id: string;
  handle: string;
  title: string;
}

interface SiteFooterProps {
  shopName: string;
  collections: NavCollection[];
  policies: FooterPolicy[];
}

export function SiteFooter({
  shopName,
  collections,
  policies,
}: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-surface-subtle">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Marque */}
          <div className="md:col-span-5">
            <Link to="/" aria-label={`${shopName} — Accueil`}>
              <img
                src="/images/logo-lockup.png"
                alt={shopName}
                width={150}
                height={34}
                className="h-8 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-secondary">
              {STORE_CONFIG.tagline}
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium text-ink-secondary">
              <span className="h-2 w-2 rounded-full bg-prime-blue" />
              France · EUR (€)
            </div>
          </div>

          {/* Collections */}
          <div className="md:col-span-4">
            <h2 className="font-display text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
              Collections
            </h2>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  to="/collections"
                  className="inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-prime-blue-text"
                >
                  Tout le catalogue
                </Link>
              </li>
              {collections.map((col) => (
                <li key={col.id}>
                  <Link
                    to={getStandardRoute(routeTemplates, 'collection', {
                      collectionHandle: col.handle,
                    })}
                    className="inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-prime-blue-text"
                  >
                    {col.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Informations & Légal */}
          <div className="md:col-span-3">
            <h2 className="font-display text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
              Informations
            </h2>
            <ul className="mt-3 space-y-1">
              <li>
                <Link
                  to="/search"
                  className="inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-prime-blue-text"
                >
                  Rechercher
                </Link>
              </li>
              <li>
                <Link
                  to="/account"
                  className="inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-prime-blue-text"
                >
                  Mon compte
                </Link>
              </li>
              <li>
                <Link
                  to="/cart"
                  className="inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-prime-blue-text"
                >
                  Mon panier
                </Link>
              </li>
              {policies.map((policy) => (
                <li key={policy.id}>
                  <Link
                    to={getStandardRoute(routeTemplates, 'policy', {
                      policyHandle: policy.handle,
                    })}
                    className="inline-flex min-h-10 items-center text-sm text-ink-secondary transition-colors hover:text-prime-blue-text"
                  >
                    {formatPolicyTitle(policy.handle, policy.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>
            © {year} {shopName}. Tous droits réservés.
          </p>
          <p>Paiement sécurisé Shopify · Prix affichés TTC en EUR (€)</p>
        </div>
      </div>
    </footer>
  );
}
