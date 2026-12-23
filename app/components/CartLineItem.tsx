import {getStandardRoute, type CartLine} from '@shopify/hydrogen';
import {Link} from 'react-router';
import {useCart, useCartForm} from '~/lib/cart';
import {closeCartDrawer} from '~/lib/cart-drawer';
import {formatPrice, shopifyImageUrl} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';

export type CartLineNode = CartLine;

interface CartLineItemProps {
  line: CartLineNode;
  inDrawer?: boolean;
}

export function CartLineItem({line, inDrawer = false}: CartLineItemProps) {
  const {formProps, register} = useCartForm();
  const pendingLines = useCart((state) => state.pending.lines);
  const lineErrors = useCart((state) => state.errors.lines);

  const isPending = pendingLines.has(line.id);
  const merchandise = line.merchandise;
  const productTitle =
    merchandise?.product?.title ?? merchandise?.title ?? 'Article';
  const productHandle = merchandise?.product?.handle;
  const productHref = productHandle
    ? getStandardRoute(routeTemplates, 'product', {
        productHandle,
      })
    : null;

  const selectedOptions = (merchandise?.selectedOptions ?? []).filter(
    (opt) => !(opt.name === 'Title' && opt.value === 'Default Title'),
  );
  const image = merchandise?.image;
  const lineTotal = line.cost?.totalAmount;
  const errorForLine = lineErrors.get(line.id)?.userErrors ?? [];

  return (
    <li
      className={`flex gap-3.5 py-4 transition-opacity ${
        isPending ? 'opacity-60' : 'opacity-100'
      }`}
    >
      {/* Miniature produit */}
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-subtle sm:h-24 sm:w-24">
        {image?.url ? (
          productHref ? (
            <Link
              to={productHref}
              onClick={inDrawer ? closeCartDrawer : undefined}
              className="block h-full w-full"
            >
              <img
                src={shopifyImageUrl(image.url, 200)}
                alt={image.altText || productTitle}
                className="h-full w-full object-contain p-1.5"
                loading="lazy"
              />
            </Link>
          ) : (
            <img
              src={shopifyImageUrl(image.url, 200)}
              alt={image.altText || productTitle}
              className="h-full w-full object-contain p-1.5"
              loading="lazy"
            />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <img
              src="/images/logo-mark.png"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 opacity-25"
            />
          </div>
        )}
      </div>

      {/* Infos & contrôles de quantité Hydrogen */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {productHref ? (
              <Link
                to={productHref}
                onClick={inDrawer ? closeCartDrawer : undefined}
                className="line-clamp-2 text-sm font-medium text-ink transition-colors hover:text-prime-blue-text"
              >
                {productTitle}
              </Link>
            ) : (
              <p className="line-clamp-2 text-sm font-medium text-ink">
                {productTitle}
              </p>
            )}

            {selectedOptions.length > 0 ? (
              <p className="mt-0.5 text-xs text-ink-muted">
                {selectedOptions
                  .map((o) => `${o.name} : ${o.value}`)
                  .join(' · ')}
              </p>
            ) : null}

            {merchandise?.availableForSale === false ? (
              <p className="mt-1 text-xs font-medium text-danger">
                Actuellement indisponible
              </p>
            ) : null}
          </div>

          {lineTotal ? (
            <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
              {formatPrice(lineTotal)}
            </span>
          ) : null}
        </div>

        <form
          {...formProps()}
          className="mt-2.5 flex items-center justify-between gap-2"
        >
          <button {...register('set')} />
          <input type="hidden" {...register('lineId', {value: line.id})} />

          <div className="inline-flex items-center rounded-full border border-border bg-surface">
            <button
              type="submit"
              {...register('decrease')}
              aria-label={`Diminuer la quantité de ${productTitle}`}
              className="flex h-11 w-11 items-center justify-center rounded-l-full text-base font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-40"
            >
              −
            </button>
            <input
              {...register('quantity', {
                value: line.quantity,
                interactive: true,
              })}
              aria-label={`Quantité pour ${productTitle}`}
              className="h-11 w-10 border-0 bg-transparent text-center text-sm font-semibold text-ink tabular-nums focus:outline-none"
            />
            <button
              type="submit"
              {...register('increase')}
              aria-label={`Augmenter la quantité de ${productTitle}`}
              className="flex h-11 w-11 items-center justify-center rounded-r-full text-base font-medium text-ink transition-colors hover:bg-surface-subtle disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="submit"
            {...register('remove')}
            aria-label={`Supprimer ${productTitle} du panier`}
            className="inline-flex min-h-11 items-center px-2.5 text-xs font-medium text-ink-muted transition-colors hover:text-danger"
          >
            Supprimer
          </button>
        </form>

        {errorForLine.length > 0 ? (
          <p role="alert" className="mt-1.5 text-xs text-danger">
            {errorForLine.map((e) => e.message).join(' ')}
          </p>
        ) : null}
      </div>
    </li>
  );
}
