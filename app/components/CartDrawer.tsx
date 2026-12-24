import {useEffect, useRef} from 'react';
import {Link} from 'react-router';
import {AnalyticsEvent, getAnalytics} from '~/lib/analytics';
import {useCart} from '~/lib/cart';
import {CART_DRAWER_ID, closeCartDrawer} from '~/lib/cart-drawer';
import {formatPrice} from '~/lib/format';
import {CartLineItem} from './CartLineItem';

export function CartDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cart = useCart((state) => state.data);
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  const lines = useCart((state) => state.data.lines.nodes);
  const totalsPending = useCart(
    (state) => state.pending.cost === true || state.revalidating === true,
  );
  const networkErrors = useCart((state) => state.errors.network);
  const cartUserErrors = useCart((state) => state.errors.cart.userErrors);

  // Publish CART_VIEWED whenever drawer opens
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const observer = new MutationObserver(() => {
      if (dialog.open) {
        getAnalytics()?.publish(AnalyticsEvent.CART_VIEWED, {
          cart: cart.id ? (cart as never) : null,
          url: window.location.href,
        });
      }
    });
    observer.observe(dialog, {attributes: true, attributeFilter: ['open']});
    return () => observer.disconnect();
  }, [cart]);

  // Fallback backdrop click dismiss for browsers without closedby="any"
  const pointerDownOnBackdrop = useRef(false);

  const subtotal = cart.cost?.subtotalAmount;
  const checkoutUrl = cart.checkoutUrl;
  const hasItems = lines.length > 0;

  return (
    <dialog
      ref={dialogRef}
      id={CART_DRAWER_ID}
      aria-labelledby="cart-drawer-title"
      closedby="any"
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current = e.target === dialogRef.current;
      }}
      onClick={(e) => {
        if (pointerDownOnBackdrop.current && e.target === dialogRef.current) {
          closeCartDrawer();
        }
        pointerDownOnBackdrop.current = false;
      }}
      className="pm-drawer"
    >
      {/* Zone 1: Header fixe */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2
            id="cart-drawer-title"
            className="font-display text-lg font-semibold text-ink"
          >
            Votre panier
          </h2>
          {totalQuantity > 0 ? (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-prime-yellow px-2 text-xs font-bold text-ink tabular-nums">
              {totalQuantity}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={closeCartDrawer}
          aria-label="Fermer le panier"
          className="flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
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

      {/* Erreurs globales panier */}
      {networkErrors.length > 0 || cartUserErrors.length > 0 ? (
        <div
          role="alert"
          className="shrink-0 border-b border-danger/20 bg-danger/5 px-5 py-3 text-xs text-danger"
        >
          {networkErrors.length > 0
            ? 'Erreur de connexion. Veuillez réessayer.'
            : cartUserErrors.map((err) => err.message).join(' ')}
        </div>
      ) : null}

      {/* Zone 2: Body scrollable */}
      <div className="flex-1 overflow-y-auto px-5">
        {hasItems ? (
          <ul className="divide-y divide-border">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} inDrawer />
            ))}
          </ul>
        ) : (
          <div className="flex h-full flex-col items-center justify-center py-16 text-center">
            <img
              src="/images/logo-mark.png"
              alt=""
              aria-hidden="true"
              className="h-16 w-16 opacity-80"
            />
            <p className="mt-5 font-display text-lg font-semibold text-ink">
              Votre panier est vide
            </p>
            <p className="mt-1.5 max-w-xs text-sm text-ink-secondary">
              Explorez nos collections pour découvrir nos produits sélectionnés.
            </p>
            <Link
              to="/collections"
              onClick={closeCartDrawer}
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
            >
              Découvrir le catalogue
            </Link>
          </div>
        )}
      </div>

      {/* Zone 3: Footer fixe (masqué quand le panier est vide) */}
      {hasItems ? (
        <div className="shrink-0 border-t border-border bg-surface-subtle/70 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-ink-secondary">
              Sous-total
            </span>
            <span
              className={`font-display text-lg font-bold text-ink tabular-nums transition-opacity ${
                totalsPending ? 'opacity-50' : 'opacity-100'
              }`}
            >
              {subtotal ? formatPrice(subtotal) : '—'}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Livraison en France ou Click &amp; Collect gratuit à Marseille au
            choix à l’étape suivante.
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {checkoutUrl ? (
              <a
                href={checkoutUrl}
                className="flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
              >
                Passer la commande
              </a>
            ) : null}

            <Link
              to="/cart"
              onClick={closeCartDrawer}
              className="flex min-h-11 w-full items-center justify-center rounded-full border border-border-strong bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
            >
              Voir le panier complet
            </Link>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
