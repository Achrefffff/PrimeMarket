import {getStandardRoute} from '@shopify/hydrogen';
import {useRef} from 'react';
import {Link, NavLink} from 'react-router';
import {useCart} from '~/lib/cart';
import {
  closeMobileMenu,
  MOBILE_MENU_ID,
  openCartDrawer,
  openMobileMenu,
  openSearchDialog,
} from '~/lib/cart-drawer';
import {routeTemplates} from '~/lib/routes';
import {STORE_CONFIG} from '~/lib/store-config';

export interface NavCollection {
  id: string;
  handle: string;
  title: string;
}

interface SiteHeaderProps {
  collections: NavCollection[];
}

export function SiteHeader({collections}: SiteHeaderProps) {
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  const mobileMenuRef = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdrop = useRef(false);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Aller au contenu principal
      </a>

      {/* Bandeau d'annonce épuré */}
      <div className="bg-ink text-white">
        <div className="mx-auto flex min-h-9 max-w-7xl items-center justify-center px-4 py-1.5 text-center text-[11px] font-medium tracking-wide sm:text-xs">
          {STORE_CONFIG.announcementBar}
        </div>
      </div>

      {/* Header sticky — Style Market Moderne (Recherche centrale + Barre 8 univers) */}
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur-md">
        {/* Ligne 1 : Logo · Barre de recherche · Compte & Panier */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[68px] sm:px-6 lg:gap-6 lg:px-8">
          {/* Gauche Mobile : Burger / Desktop : Logo lockup */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openMobileMenu}
              aria-label="Ouvrir le menu de navigation"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-subtle lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              </svg>
            </button>

            <Link
              to="/"
              aria-label="Prime Market — Accueil"
              className="hidden items-center py-1 lg:inline-flex"
            >
              <img
                src="/images/logo-lockup.png"
                alt="Prime Market"
                width={158}
                height={36}
                className="h-9 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Centre Mobile : Logo compact */}
          <Link
            to="/"
            aria-label="Prime Market — Accueil"
            className="inline-flex items-center gap-2 py-1 lg:hidden"
          >
            <img
              src="/images/logo-lockup.png"
              alt="Prime Market"
              width={132}
              height={30}
              className="h-7 w-auto object-contain"
            />
          </Link>

          {/* Centre Desktop : Vraie barre de recherche pilule */}
          <a
            href="/search"
            onClick={(e) => {
              if (
                e.button !== 0 ||
                e.metaKey ||
                e.ctrlKey ||
                e.shiftKey ||
                e.altKey
              ) {
                return;
              }
              e.preventDefault();
              openSearchDialog();
            }}
            aria-label="Rechercher un produit"
            className="group hidden h-11 flex-1 items-center justify-between rounded-full border border-border-strong bg-surface-subtle/80 pr-1.5 pl-4 text-sm text-ink-muted transition-all hover:border-prime-blue hover:bg-white lg:flex lg:max-w-xl"
          >
            <span className="flex items-center gap-2.5 truncate">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-prime-blue-text"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
                />
              </svg>
              <span className="truncate">
                Rechercher un squishy, parfum, valise, cuisine…
              </span>
            </span>
            <span className="inline-flex h-8 shrink-0 items-center rounded-full bg-prime-blue-soft px-3.5 text-xs font-semibold text-prime-blue-text transition-colors group-hover:bg-prime-blue group-hover:text-white">
              Rechercher
            </span>
          </a>

          {/* Droite : Recherche mobile + Compte + Panier */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href="/search"
              onClick={(e) => {
                if (
                  e.button !== 0 ||
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey
                ) {
                  return;
                }
                e.preventDefault();
                openSearchDialog();
              }}
              aria-label="Rechercher un produit"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-subtle lg:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
                />
              </svg>
            </a>

            <Link
              to="/account"
              aria-label="Mon compte"
              className="hidden min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle sm:inline-flex"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                />
              </svg>
              <span className="hidden xl:inline">Compte</span>
            </Link>

            <a
              href="/cart"
              onClick={(e) => {
                if (
                  e.button !== 0 ||
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.altKey
                ) {
                  return;
                }
                e.preventDefault();
                openCartDrawer();
              }}
              aria-label={`Ouvrir le panier (${totalQuantity} article${totalQuantity > 1 ? 's' : ''})`}
              className="relative inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-ink transition-colors hover:bg-surface-subtle lg:bg-ink lg:px-4 lg:text-white lg:hover:bg-prime-blue-text"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                />
              </svg>
              <span className="hidden text-sm font-semibold lg:inline">
                Panier
              </span>
              {totalQuantity > 0 ? (
                <span className="absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-prime-yellow px-1.5 text-[11px] font-bold text-ink tabular-nums shadow-xs lg:static">
                  {totalQuantity > 99 ? '99+' : totalQuantity}
                </span>
              ) : null}
            </a>
          </div>
        </div>

        {/* Ligne 2 Desktop : Toutes les 8 collections en accès direct */}
        <div className="hidden border-t border-border/70 bg-white lg:block">
          <nav
            aria-label="Navigation principale"
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-6 py-1.5 lg:px-8"
          >
            <NavLink
              to="/collections"
              end
              className={({isActive}) =>
                `inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-ink text-white'
                    : 'bg-surface-subtle text-ink hover:bg-prime-blue-soft hover:text-prime-blue-text'
                }`
              }
            >
              Tout voir
            </NavLink>
            {collections.map((col) => {
              const href = getStandardRoute(routeTemplates, 'collection', {
                collectionHandle: col.handle,
              });
              const isSquishies = col.handle === 'squishies';
              return (
                <NavLink
                  key={col.id}
                  to={href}
                  prefetch="intent"
                  className={({isActive}) =>
                    `inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-prime-blue-soft font-semibold text-prime-blue-text'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                    }`
                  }
                >
                  {isSquishies ? (
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-prime-yellow"
                    />
                  ) : null}
                  {col.title}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Menu tiroir Mobile (<dialog>) */}
      <dialog
        ref={mobileMenuRef}
        id={MOBILE_MENU_ID}
        aria-labelledby="mobile-menu-title"
        closedby="any"
        onPointerDown={(e) => {
          pointerDownOnBackdrop.current = e.target === mobileMenuRef.current;
        }}
        onClick={(e) => {
          if (pointerDownOnBackdrop.current && e.target === mobileMenuRef.current) {
            closeMobileMenu();
          }
          pointerDownOnBackdrop.current = false;
        }}
        className="pm-drawer-left"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <img
            src="/images/logo-lockup.png"
            alt="Prime Market"
            className="h-7 w-auto object-contain"
          />
          <h2 id="mobile-menu-title" className="sr-only">
            Menu de navigation
          </h2>
          <button
            type="button"
            onClick={closeMobileMenu}
            aria-label="Fermer le menu"
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-subtle hover:text-ink"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <nav
          aria-label="Navigation mobile"
          className="flex-1 overflow-y-auto px-4 py-4"
        >
          <ul className="space-y-1">
            <li>
              <Link
                to="/"
                onClick={closeMobileMenu}
                className="flex min-h-12 items-center rounded-xl px-3.5 text-base font-medium text-ink hover:bg-surface-subtle"
              >
                Accueil
              </Link>
            </li>
            <li>
              <Link
                to="/collections"
                onClick={closeMobileMenu}
                className="flex min-h-12 items-center rounded-xl px-3.5 text-base font-semibold text-prime-blue-text hover:bg-prime-blue-soft"
              >
                Toutes les collections
              </Link>
            </li>
            {collections.map((col) => (
              <li key={col.id}>
                <Link
                  to={getStandardRoute(routeTemplates, 'collection', {
                    collectionHandle: col.handle,
                  })}
                  onClick={closeMobileMenu}
                  className="flex min-h-12 items-center justify-between rounded-xl px-3.5 text-base font-medium text-ink hover:bg-surface-subtle"
                >
                  <span>{col.title}</span>
                  <span aria-hidden="true" className="text-ink-muted">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Link
            to="/account"
            onClick={closeMobileMenu}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-4 text-sm font-semibold text-ink hover:bg-surface-subtle"
          >
            Mon compte
          </Link>
        </div>
      </dialog>
    </>
  );
}
