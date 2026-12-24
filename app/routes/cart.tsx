import {useEffect, useId} from 'react';
import {Link} from 'react-router';
import type {Route} from './+types/cart';
import {CartLineItem} from '~/components/CartLineItem';
import {AnalyticsEvent, getAnalytics} from '~/lib/analytics';
import {useCart, useCartForm} from '~/lib/cart';
import {getServerShopifyHandlers} from '~/lib/cart-handlers';
import {formatPrice} from '~/lib/format';
import {
  envContext,
  readonlySessionContext,
  requestContextContext,
  storefrontContext,
} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

export const meta: Route.MetaFunction = () => [
  {title: `Votre panier — ${STORE_CONFIG.brandName}`},
  {name: 'robots', content: 'noindex'},
];

export async function loader({context, request}: Route.LoaderArgs) {
  const storefrontClient = context.get(storefrontContext);
  const env = context.get(envContext);
  const requestContext = context.get(requestContextContext);
  const sessionManager = context.get(readonlySessionContext);
  const {cartHandlers} = getServerShopifyHandlers(env);
  const {data} = await cartHandlers.get({
    storefrontClient,
    request,
    sessionManager,
    requestContext,
  });
  return {cartData: data};
}

export default function CartPage() {
  const cart = useCart((state) => state.data);
  const lines = useCart((state) => state.data.lines.nodes);
  const totalQuantity = useCart((state) => state.data.totalQuantity);
  const totalsPending = useCart(
    (state) => state.pending.cost === true || state.revalidating === true,
  );
  const discountPending = useCart(
    (state) => state.pending.discountCodes.size > 0,
  );
  const notePending = useCart((state) => state.pending.note);
  const userErrors = useCart((state) => state.errors.cart.userErrors);
  const networkErrors = useCart((state) => state.errors.network);

  const {formProps, register} = useCartForm();
  const noteId = useId();
  const discountId = useId();

  useEffect(() => {
    getAnalytics()?.publish(AnalyticsEvent.CART_VIEWED, {
      cart: cart.id ? (cart as never) : null,
      url: window.location.href,
    });
  }, [cart]);

  const appliedDiscounts = (cart.discountCodes ?? []).filter(
    (d) => d.applicable,
  );
  const subtotal = cart.cost?.subtotalAmount;
  const total = cart.cost?.totalAmount;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Votre panier
          {totalQuantity > 0 ? (
            <span className="ml-3 text-lg font-medium text-ink-muted tabular-nums">
              ({totalQuantity} article{totalQuantity > 1 ? 's' : ''})
            </span>
          ) : null}
        </h1>
        <Link
          to="/collections"
          className="inline-flex min-h-11 items-center text-sm font-medium text-prime-blue-text underline-offset-4 hover:underline"
        >
          ← Continuer vos achats
        </Link>
      </div>

      {networkErrors.length > 0 || userErrors.length > 0 ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {networkErrors.length > 0
            ? 'Erreur réseau lors de la mise à jour du panier.'
            : userErrors.map((e) => e.message).join(' ')}
        </div>
      ) : null}

      {lines.length === 0 ? (
        <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
          <img
            src="/images/logo-mark.png"
            alt=""
            aria-hidden="true"
            className="h-16 w-16 opacity-80"
          />
          <h2 className="mt-6 font-display text-xl font-semibold text-ink">
            Votre panier est vide
          </h2>
          <p className="mt-2 text-sm text-ink-secondary">
            Découvrez nos sélections et ajoutez vos articles favoris en un clic.
          </p>
          <Link
            to="/collections"
            className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
          >
            Découvrir le catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Lignes du panier */}
          <div className="lg:col-span-7">
            <ul className="divide-y divide-border">
              {lines.map((line) => (
                <CartLineItem key={line.id} line={line} />
              ))}
            </ul>
          </div>

          {/* Récapitulatif + Code promo + Note */}
          <aside className="lg:col-span-5">
            <div className="rounded-3xl border border-border bg-surface-subtle p-6 sm:p-8 lg:sticky lg:top-24">
              <h2 className="font-display text-lg font-semibold text-ink">
                Récapitulatif
              </h2>

              {/* Code promo */}
              <form {...formProps()} className="mt-5">
                <label
                  htmlFor={discountId}
                  className="block text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase"
                >
                  Code promotionnel
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id={discountId}
                    {...register('discountCode', {defaultValue: ''})}
                    placeholder="Ex. BIENVENUE10"
                    className="min-h-11 flex-1 rounded-full border border-border-strong bg-white px-4 text-sm text-ink placeholder:text-ink-muted focus:border-prime-blue-text focus:outline-none"
                  />
                  <button
                    type="submit"
                    {...register('discount-apply')}
                    disabled={discountPending}
                    className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted disabled:opacity-50"
                  >
                    Appliquer
                  </button>
                </div>
              </form>

              {appliedDiscounts.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {appliedDiscounts.map((d) => (
                    <form
                      key={d.code}
                      {...formProps()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-prime-yellow px-3 py-1 text-xs font-semibold text-ink"
                    >
                      <input
                        type="hidden"
                        {...register('discountCode', {value: d.code})}
                      />
                      <span>{d.code}</span>
                      <button
                        type="submit"
                        {...register('discount-remove')}
                        aria-label={`Retirer le code ${d.code}`}
                        className="ml-1 font-bold hover:text-danger"
                      >
                        ×
                      </button>
                    </form>
                  ))}
                </div>
              ) : null}

              {/* Note de commande */}
              <form {...formProps()} className="mt-5">
                <label
                  htmlFor={noteId}
                  className="block text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase"
                >
                  Note de commande (optionnel)
                </label>
                <textarea
                  id={noteId}
                  rows={2}
                  {...register('note', {defaultValue: cart.note ?? ''})}
                  placeholder="Instructions de livraison ou message…"
                  className="mt-2 w-full rounded-2xl border border-border-strong bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-prime-blue-text focus:outline-none"
                />
                <button
                  type="submit"
                  {...register('note-update')}
                  disabled={notePending}
                  className="mt-2 inline-flex min-h-10 items-center text-xs font-semibold text-prime-blue-text hover:underline disabled:opacity-50"
                >
                  {notePending ? 'Enregistrement…' : 'Enregistrer la note'}
                </button>
              </form>

              {/* Totaux */}
              <dl className="mt-6 space-y-2.5 border-t border-border pt-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-secondary">Sous-total</dt>
                  <dd
                    className={`font-semibold text-ink tabular-nums transition-opacity ${
                      totalsPending ? 'opacity-50' : 'opacity-100'
                    }`}
                  >
                    {subtotal ? formatPrice(subtotal) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-secondary">Livraison / Retrait</dt>
                  <dd className="text-right text-ink-muted">
                    Expédition ou Click &amp; Collect gratuit au choix
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base">
                  <dt className="font-display font-semibold text-ink">
                    Total estimé
                  </dt>
                  <dd
                    className={`font-display text-lg font-bold text-ink tabular-nums transition-opacity ${
                      totalsPending ? 'opacity-50' : 'opacity-100'
                    }`}
                  >
                    {total ? formatPrice(total) : subtotal ? formatPrice(subtotal) : '—'}
                  </dd>
                </div>
              </dl>

              {cart.checkoutUrl ? (
                <a
                  href={cart.checkoutUrl}
                  className="mt-6 flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
                >
                  Passer la commande
                </a>
              ) : null}

              <p className="mt-3 text-center text-xs text-ink-muted">
                {STORE_CONFIG.paymentInfo}
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
