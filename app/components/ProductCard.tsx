import {getStandardRoute, type MoneyV2} from '@shopify/hydrogen';
import {ProductView} from '@shopify/hydrogen/react';
import {useState} from 'react';
import {Link} from 'react-router';
import {useCartForm} from '~/lib/cart';
import {openCartDrawer} from '~/lib/cart-drawer';
import {
  cleanVendor,
  formatPrice,
  shopifyImageSrcSet,
  shopifyImageUrl,
} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';

export interface ProductCardData {
  id: string;
  handle: string;
  title: string;
  vendor?: string | null;
  availableForSale?: boolean;
  options?: Array<{
    optionValues: Array<{name: string}>;
  }>;
  featuredImage?: {
    url: string;
    altText?: string | null;
    width?: number | null;
    height?: number | null;
  } | null;
  priceRange: {
    minVariantPrice: MoneyV2;
    maxVariantPrice?: MoneyV2;
  };
  compareAtPriceRange?: {
    minVariantPrice: MoneyV2;
  } | null;
  selectedOrFirstAvailableVariant?: {
    id: string;
    title?: string | null;
    availableForSale?: boolean;
    price: MoneyV2;
    compareAtPrice?: MoneyV2 | null;
  } | null;
}

interface ProductCardProps {
  product: ProductCardData;
  viewContext?: 'collection' | 'search' | 'recommendation';
  priority?: boolean;
}

export function ProductCard({
  product,
  viewContext = 'collection',
  priority = false,
}: ProductCardProps) {
  const {formProps, register} = useCartForm();
  const [adding, setAdding] = useState(false);

  const href = getStandardRoute(routeTemplates, 'product', {
    productHandle: product.handle,
  });

  const variant = product.selectedOrFirstAvailableVariant;
  const price = variant?.price ?? product.priceRange.minVariantPrice;
  const compareAt =
    variant?.compareAtPrice ??
    (product.compareAtPriceRange?.minVariantPrice &&
    Number(product.compareAtPriceRange.minVariantPrice.amount) >
      Number(price.amount)
      ? product.compareAtPriceRange.minVariantPrice
      : null);

  const isOnSale =
    compareAt != null && Number(compareAt.amount) > Number(price.amount);
  const isAvailable =
    product.availableForSale ?? variant?.availableForSale ?? true;
  const hasPriceRange =
    product.priceRange.maxVariantPrice != null &&
    product.priceRange.maxVariantPrice.amount !==
      product.priceRange.minVariantPrice.amount;
  const hasMultipleOptions = (product.options ?? []).some(
    (opt) => opt.optionValues.length > 1,
  );

  const vendorLabel = cleanVendor(product.vendor);
  const image = product.featuredImage;

  return (
    <ProductView
      product={{
        id: product.id,
        title: product.title,
        handle: product.handle,
      }}
      context={viewContext}
      className="block"
    >
      <article className="group flex h-full flex-col">
        <Link
          to={href}
          prefetch="intent"
          className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle transition-[border-color,box-shadow] duration-300 group-hover:border-border-strong group-hover:shadow-[var(--shadow-card-hover)]"
        >
          {image ? (
            <img
              src={shopifyImageUrl(image.url, 640)}
              srcSet={shopifyImageSrcSet(image.url, [320, 480, 640, 960])}
              sizes="(min-width: 1024px) 24vw, (min-width: 768px) 31vw, 46vw"
              alt={image.altText || product.title}
              loading={priority ? 'eager' : 'lazy'}
              decoding={priority ? 'sync' : 'async'}
              fetchPriority={priority ? 'high' : 'auto'}
              className="h-full w-full object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-6">
              <img
                src="/images/logo-mark.png"
                alt=""
                aria-hidden="true"
                className="h-12 w-12 opacity-25"
              />
            </div>
          )}

          {/* Badge unique discret en haut à gauche */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
            {!isAvailable ? (
              <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold tracking-wide text-ink-secondary">
                Épuisé
              </span>
            ) : isOnSale ? (
              <span className="rounded-full bg-prime-yellow px-2.5 py-1 text-[11px] font-semibold tracking-wide text-ink">
                Offre
              </span>
            ) : null}
          </div>
        </Link>

        <div className="mt-3 flex flex-1 flex-col justify-between gap-2 px-0.5">
          <div>
            {vendorLabel ? (
              <p className="text-[11px] font-medium tracking-wider text-ink-muted uppercase">
                {vendorLabel}
              </p>
            ) : null}
            <h3 className="mt-0.5 line-clamp-2 font-sans text-[14px] leading-snug font-medium text-ink transition-colors group-hover:text-prime-blue-text sm:text-[15px]">
              <Link to={href} prefetch="intent">
                {product.title}
              </Link>
            </h3>
          </div>

          <div className="space-y-2.5 pt-0.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-[15px] font-semibold text-ink tabular-nums">
                {hasPriceRange
                  ? `Dès ${formatPrice(product.priceRange.minVariantPrice)}`
                  : formatPrice(price)}
              </span>
              {isOnSale && compareAt ? (
                <span className="text-xs text-ink-muted line-through tabular-nums">
                  {formatPrice(compareAt)}
                </span>
              ) : null}
            </div>

            {/* Action rapide minimaliste */}
            {!isAvailable ? (
              <button
                type="button"
                disabled
                className="flex min-h-11 w-full cursor-not-allowed items-center justify-center rounded-full border border-border bg-surface-subtle px-4 text-xs font-medium text-ink-muted"
              >
                Épuisé
              </button>
            ) : hasMultipleOptions || !variant?.id ? (
              <Link
                to={href}
                prefetch="intent"
                className="flex min-h-11 w-full items-center justify-center rounded-full border border-border-strong bg-white px-4 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
              >
                Choisir une option
              </Link>
            ) : (
              <form
                {...formProps({
                  beforeSubmit: () => setAdding(true),
                  afterSubmit: () => {
                    setAdding(false);
                    openCartDrawer();
                  },
                })}
              >
                <input
                  type="hidden"
                  {...register('merchandiseId', {value: variant.id})}
                />
                <input type="hidden" {...register('quantity', {value: 1})} />
                <button
                  type="submit"
                  {...register('add')}
                  disabled={adding}
                  aria-busy={adding}
                  className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-border-strong bg-white px-4 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:opacity-50"
                >
                  {adding ? 'Ajout…' : '+ Ajouter'}
                </button>
              </form>
            )}
          </div>
        </div>
      </article>
    </ProductView>
  );
}
