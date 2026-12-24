import {
  buildProductSelectionSearchParams,
  getSelectedProductOptions,
  getStandardRoute,
  gql,
} from '@shopify/hydrogen';
import {createProductComponents, ProductView} from '@shopify/hydrogen/react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import {Link, useLocation, useNavigate} from 'react-router';
import type {Route} from './+types/products.$handle';
import {ProductCard} from '~/components/ProductCard';
import {AnalyticsEvent, getAnalytics} from '~/lib/analytics';
import {openCartDrawer} from '~/lib/cart-drawer';
import {
  cleanVendor,
  formatPickupTime,
  formatPrice,
  shopifyImageSrcSet,
  shopifyImageUrl,
} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const PRODUCT_OPTIONS_QUERY = gql(`
  query ProductOptionsOnly($handle: String!) {
    product(handle: $handle) {
      id
      options {
        name
      }
    }
  }
`);

const PRODUCT_DETAIL_QUERY = gql(`
  query ProductDetail(
    $handle: String!
    $selectedOptions: [SelectedOptionInput!]!
  ) {
    product(handle: $handle) {
      id
      handle
      title
      vendor
      productType
      description
      descriptionHtml
      availableForSale
      encodedVariantExistence
      encodedVariantAvailability
      seo {
        title
        description
      }
      images(first: 12) {
        nodes {
          id
          url
          altText
          width
          height
        }
      }
      collections(first: 1) {
        nodes {
          id
          handle
          title
        }
      }
      options {
        name
        optionValues {
          name
          firstSelectableVariant {
            id
            title
            availableForSale
            sku
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            image {
              id
              url
              altText
              width
              height
            }
            selectedOptions {
              name
              value
            }
            product {
              handle
              title
            }
            storeAvailability(first: 5) {
              nodes {
                available
                pickUpTime
                location {
                  id
                  name
                  address {
                    address1
                    city
                    zip
                  }
                }
              }
            }
          }
          swatch {
            color
          }
        }
      }
      adjacentVariants(selectedOptions: $selectedOptions) {
        id
        title
        availableForSale
        sku
        price {
          amount
          currencyCode
        }
        compareAtPrice {
          amount
          currencyCode
        }
        image {
          id
          url
          altText
          width
          height
        }
        selectedOptions {
          name
          value
        }
        product {
          handle
          title
        }
        storeAvailability(first: 5) {
          nodes {
            available
            pickUpTime
            location {
              id
              name
              address {
                address1
                city
                zip
              }
            }
          }
        }
      }
      selectedOrFirstAvailableVariant(
        selectedOptions: $selectedOptions
        ignoreUnknownOptions: true
        caseInsensitiveMatch: true
      ) {
        id
        title
        availableForSale
        sku
        price {
          amount
          currencyCode
        }
        compareAtPrice {
          amount
          currencyCode
        }
        image {
          id
          url
          altText
          width
          height
        }
        selectedOptions {
          name
          value
        }
        product {
          handle
          title
        }
        storeAvailability(first: 5) {
          nodes {
            available
            pickUpTime
            location {
              id
              name
              address {
                address1
                city
                zip
              }
            }
          }
        }
      }
    }
  }
`);

const RECOMMENDATIONS_QUERY = gql(`
  query ProductRecommendations($productId: ID!) {
    productRecommendations(productId: $productId) {
      id
      handle
      title
      vendor
      availableForSale
      options(first: 3) {
        optionValues {
          name
        }
      }
      featuredImage {
        url
        altText
        width
        height
      }
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
        maxVariantPrice {
          amount
          currencyCode
        }
      }
      compareAtPriceRange {
        minVariantPrice {
          amount
          currencyCode
        }
      }
      selectedOrFirstAvailableVariant {
        id
        title
        availableForSale
        price {
          amount
          currencyCode
        }
        compareAtPrice {
          amount
          currencyCode
        }
      }
    }
  }
`);

type ProductDetailData = Awaited<ReturnType<typeof loader>>['product'];

const {ProductProvider, useProductForm} =
  createProductComponents<ProductDetailData>();

function buildVariantPath(
  product: ProductDetailData,
  selectedOptions: Array<{name: string; value: string}>,
  handle?: string,
  base?: URLSearchParams,
): string {
  const params = buildProductSelectionSearchParams({
    selectedOptions,
    optionNames: product.options.map((o) => o.name),
    base,
  });
  const basePath = getStandardRoute(routeTemplates, 'product', {
    productHandle: handle || product.handle,
  });
  return params.size ? `${basePath}?${params.toString()}` : basePath;
}

export const meta: Route.MetaFunction = ({data}) => {
  if (!data?.product) {
    return [{title: `Produit introuvable — ${STORE_CONFIG.brandName}`}];
  }
  const product = data.product;
  const title = `${product.seo?.title || product.title} — ${STORE_CONFIG.brandName}`;
  const description =
    product.seo?.description ||
    product.description?.slice(0, 155) ||
    `${product.title} sur ${STORE_CONFIG.brandName}.`;
  const imageUrl =
    product.selectedOrFirstAvailableVariant?.image?.url ||
    product.images.nodes[0]?.url;

  return [
    {title},
    {name: 'description', content: description},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:type', content: 'product'},
    ...(imageUrl ? [{property: 'og:image', content: imageUrl}] : []),
  ];
};

export async function loader({context, params, request}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const url = new URL(request.url);

  const optRes = await storefront.graphql(PRODUCT_OPTIONS_QUERY, {
    variables: {handle: params.handle},
  });
  if (!optRes.data?.product) {
    throw new Response('Produit introuvable', {status: 404});
  }

  const allowedOptionNames = optRes.data.product.options.map((o) => o.name);
  const selectedOptions = getSelectedProductOptions({
    searchParams: url.searchParams,
    allowedOptionNames,
  });

  const [detailRes, recRes] = await Promise.all([
    storefront.graphql(PRODUCT_DETAIL_QUERY, {
      variables: {
        handle: params.handle,
        selectedOptions,
      },
    }),
    storefront.graphql(RECOMMENDATIONS_QUERY, {
      variables: {productId: optRes.data.product.id},
    }),
  ]);

  const product = detailRes.data?.product;
  if (!product) {
    throw new Response('Produit introuvable', {status: 404});
  }

  return {
    origin: url.origin,
    product,
    recommendations: (recRes.data?.productRecommendations ?? []).slice(0, 4),
  };
}

export default function ProductDetailRoute({loaderData}: Route.ComponentProps) {
  const {product, recommendations, origin} = loaderData;
  const navigate = useNavigate();
  const location = useLocation();

  const activeVariant = product.selectedOrFirstAvailableVariant;

  useEffect(() => {
    if (!activeVariant) return;
    getAnalytics()?.publish(AnalyticsEvent.PRODUCT_VIEWED, {
      products: [
        {
          id: product.id,
          title: product.title,
          price: activeVariant.price,
          vendor: product.vendor,
          variantId: activeVariant.id,
          variantTitle: activeVariant.title,
          quantity: 1,
        },
      ],
      url: window.location.href,
    });
  }, [product.id, product.title, product.vendor, activeVariant]);

  const primaryCollection = product.collections.nodes[0];
  const productUrl = `${origin}${getStandardRoute(routeTemplates, 'product', {productHandle: product.handle})}`;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description,
    image: product.images.nodes.map((img) => img.url),
    brand: {
      '@type': 'Brand',
      name: cleanVendor(product.vendor) || STORE_CONFIG.brandName,
    },
    ...(activeVariant
      ? {
          sku: activeVariant.sku || undefined,
          offers: {
            '@type': 'Offer',
            url: productUrl,
            priceCurrency: activeVariant.price.currencyCode,
            price: activeVariant.price.amount,
            availability: activeVariant.availableForSale
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Accueil',
        item: `${origin}/`,
      },
      ...(primaryCollection
        ? [
            {
              '@type': 'ListItem',
              position: 2,
              name: primaryCollection.title,
              item: `${origin}${getStandardRoute(routeTemplates, 'collection', {collectionHandle: primaryCollection.handle})}`,
            },
          ]
        : []),
      {
        '@type': 'ListItem',
        position: primaryCollection ? 3 : 2,
        name: product.title,
        item: productUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(productJsonLd)}}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(breadcrumbJsonLd)}}
      />

      <ProductView
        product={{
          id: product.id,
          title: product.title,
          handle: product.handle,
          selectedOrFirstAvailableVariant: activeVariant,
        }}
        context="page"
        className="block"
      >
        <ProductProvider
          product={product}
          onSelect={(result) => {
            const target = buildVariantPath(
              product,
              result.selectedOptions,
              result.selectedVariant?.product?.handle,
              new URLSearchParams(location.search),
            );
            void navigate(target, {
              replace: true,
              preventScrollReset: true,
            });
          }}
        >
          <ProductDetailContent product={product} />
        </ProductProvider>
      </ProductView>

      {/* Produits recommandés */}
      {recommendations.length > 0 ? (
        <section className="border-t border-border bg-surface-subtle/50">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              Vous aimerez aussi
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4 lg:gap-6">
              {recommendations.map((rec) => (
                <ProductCard
                  key={rec.id}
                  product={rec}
                  viewContext="recommendation"
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

function ProductDetailContent({product}: {product: ProductDetailData}) {
  const {options, selectedVariant, errors, pending, formProps, register} =
    useProductForm();
  const location = useLocation();
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showStickyBar, setShowStickyBar] = useState(false);

  const mainCtaRef = useRef<HTMLDivElement>(null);
  const mobileGalleryRef = useRef<HTMLDivElement>(null);

  const baseParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );

  // Build deduplicated gallery putting selectedVariant image first if present
  const galleryImages = useMemo(() => {
    const list = [...product.images.nodes];
    const variantImg = selectedVariant?.image;
    if (variantImg && !list.some((img) => img.url === variantImg.url)) {
      list.unshift(variantImg);
    }
    return list;
  }, [product.images.nodes, selectedVariant?.image]);

  // Sync active gallery index (desktop + mobile carousel) when variant changes image
  useEffect(() => {
    const vUrl = selectedVariant?.image?.url;
    if (!vUrl) return;
    const idx = galleryImages.findIndex((img) => img.url === vUrl);
    if (idx >= 0) {
      setActiveImageIdx(idx);
      const mobileEl = mobileGalleryRef.current;
      if (mobileEl && mobileEl.clientWidth > 0) {
        mobileEl.scrollTo({
          left: idx * mobileEl.clientWidth,
          behavior: 'smooth',
        });
      }
    }
  }, [selectedVariant?.image?.url, galleryImages]);

  // Observe main Add-to-Cart button to reveal Mobile Sticky Add-to-Cart bar
  useEffect(() => {
    const target = mainCtaRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      {threshold: 0.1},
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const primaryCollection = product.collections.nodes[0];
  const hasMultipleOptions = options.some((o) => o.values.length > 1);
  const price = selectedVariant?.price;
  const compareAt = selectedVariant?.compareAtPrice;
  const isOnSale =
    price != null &&
    compareAt != null &&
    Number(compareAt.amount) > Number(price.amount);
  const isAvailable = Boolean(selectedVariant?.availableForSale);

  const addFormProps = formProps({
    afterSubmit: () => {
      openCartDrawer();
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-12">
      {/* Fil d'Ariane */}
      <nav aria-label="Fil d’Ariane" className="mb-5 text-xs text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/" className="hover:text-prime-blue-text">
              Accueil
            </Link>
          </li>
          {primaryCollection ? (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  to={getStandardRoute(routeTemplates, 'collection', {
                    collectionHandle: primaryCollection.handle,
                  })}
                  className="hover:text-prime-blue-text"
                >
                  {primaryCollection.title}
                </Link>
              </li>
            </>
          ) : null}
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="line-clamp-1 font-medium text-ink">
            {product.title}
          </li>
        </ol>
      </nav>

      {/* Split 12 colonnes Desktop / Empilé Mobile */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Galerie Produit (7 cols desktop) */}
        <div className="lg:col-span-7">
          {/* Mobile Carousel Swipeable */}
          <div className="relative lg:hidden">
            <div
              ref={mobileGalleryRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const idx = Math.round(el.scrollLeft / el.clientWidth);
                if (idx !== activeImageIdx) setActiveImageIdx(idx);
              }}
              className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-3xl border border-border bg-surface-subtle"
            >
              {galleryImages.map((img, idx) => (
                <div
                  key={img.id ?? img.url}
                  className="aspect-square w-full shrink-0 snap-center p-5"
                >
                  <img
                    src={shopifyImageUrl(img.url, 800)}
                    srcSet={shopifyImageSrcSet(img.url, [360, 640, 960])}
                    sizes="94vw"
                    alt={img.altText || product.title}
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    className="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>

            {galleryImages.length > 1 ? (
              <div className="mt-3 flex items-center justify-center gap-1.5">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.id ?? img.url}
                    type="button"
                    aria-label={`Afficher l’image ${idx + 1}`}
                    onClick={() => {
                      setActiveImageIdx(idx);
                      mobileGalleryRef.current?.scrollTo({
                        left: idx * (mobileGalleryRef.current?.clientWidth || 0),
                        behavior: 'smooth',
                      });
                    }}
                    className={`h-2 rounded-full transition-all ${
                      idx === activeImageIdx
                        ? 'w-6 bg-prime-blue-text'
                        : 'w-2 bg-border-strong'
                    }`}
                  />
                ))}
              </div>
            ) : null}
          </div>

          {/* Desktop Galerie Principale + Vignettes */}
          <div className="hidden lg:block">
            <div className="aspect-[4/4] overflow-hidden rounded-3xl border border-border bg-surface-subtle p-8">
              {galleryImages[activeImageIdx] ? (
                <img
                  src={shopifyImageUrl(galleryImages[activeImageIdx].url, 1200)}
                  srcSet={shopifyImageSrcSet(
                    galleryImages[activeImageIdx].url,
                    [640, 960, 1280],
                  )}
                  sizes="(min-width: 1024px) 55vw, 94vw"
                  alt={galleryImages[activeImageIdx].altText || product.title}
                  fetchPriority="high"
                  className="h-full w-full object-contain"
                />
              ) : null}
            </div>

            {galleryImages.length > 1 ? (
              <div className="mt-4 grid grid-cols-5 gap-3">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.id ?? img.url}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`Voir la photo ${idx + 1}`}
                    aria-current={idx === activeImageIdx ? 'true' : undefined}
                    className={`aspect-square overflow-hidden rounded-2xl border bg-surface-subtle p-2 transition-all ${
                      idx === activeImageIdx
                        ? 'border-prime-blue-text ring-2 ring-prime-blue-text/20'
                        : 'border-border hover:border-border-strong'
                    }`}
                  >
                    <img
                      src={shopifyImageUrl(img.url, 240)}
                      alt={img.altText || product.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Panneau d'achat Sticky (5 cols desktop) */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            {cleanVendor(product.vendor) ? (
              <p className="text-xs font-semibold tracking-[0.14em] text-prime-blue-text uppercase">
                {cleanVendor(product.vendor)}
              </p>
            ) : null}

            <h1 className="mt-1.5 font-display text-2xl leading-tight font-semibold tracking-[-0.025em] text-ink sm:text-3xl">
              {product.title}
            </h1>

            {/* Prix + Disponibilité */}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {price ? (
                <span className="font-display text-2xl font-bold text-ink tabular-nums sm:text-[26px]">
                  {formatPrice(price)}
                </span>
              ) : null}

              {isOnSale && compareAt ? (
                <span className="text-base text-ink-muted line-through tabular-nums">
                  {formatPrice(compareAt)}
                </span>
              ) : null}

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isAvailable
                    ? 'bg-success/10 text-success'
                    : 'bg-surface-muted text-ink-secondary'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isAvailable ? 'bg-success' : 'bg-ink-muted'
                  }`}
                />
                {isAvailable ? 'En stock' : 'Épuisé'}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-ink-muted">
              TVA incluse. Frais d’expédition calculés au paiement.
            </p>

            {/* Formulaire Produit Hydrogen (variantes + quantité + ajout panier) */}
            <form {...addFormProps} className="mt-6 space-y-5">
              <input type="hidden" {...register('merchandiseId', {})} />

              {/* Sélecteur de variantes (masqué si produit à 1 seule variante) */}
              {hasMultipleOptions ? (
                <div className="space-y-4">
                  {options.map((option) => {
                    if (option.values.length <= 1) return null;
                    const selectedVal = option.values.find((v) => v.selected);
                    return (
                      <div key={option.name}>
                        <div className="mb-2 flex items-baseline justify-between">
                          <span className="text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase">
                            {option.name}
                          </span>
                          {selectedVal ? (
                            <span className="text-sm font-medium text-ink">
                              {selectedVal.name}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {option.values.map((val) => {
                            if (!val.exists) {
                              return (
                                <button
                                  key={val.name}
                                  type="button"
                                  disabled
                                  aria-pressed={val.selected}
                                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-surface-subtle px-4 text-sm text-ink-muted line-through opacity-50"
                                >
                                  {val.name}
                                </button>
                              );
                            }

                            const targetUrl = buildVariantPath(
                              product,
                              val.selectedOptions,
                              val.handle,
                              baseParams,
                            );
                            const isSameProduct = val.handle === product.handle;

                            if (!isSameProduct) {
                              return (
                                <Link
                                  key={val.name}
                                  to={targetUrl}
                                  preventScrollReset
                                  data-available={
                                    val.available ? 'true' : 'false'
                                  }
                                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                                    val.selected
                                      ? 'border-ink bg-ink text-white'
                                      : 'border-border-strong bg-white text-ink hover:border-ink'
                                  } ${!val.available ? 'opacity-55' : ''}`}
                                >
                                  {val.name}
                                  {!val.available ? (
                                    <span className="sr-only"> (Épuisé)</span>
                                  ) : null}
                                </Link>
                              );
                            }

                            const registered = register('optionValue', {
                              optionName: option.name,
                              value: val.name,
                            });
                            const onSelectLink = (
                              event: MouseEvent<HTMLAnchorElement>,
                            ) => {
                              if (
                                event.defaultPrevented ||
                                event.button !== 0 ||
                                event.metaKey ||
                                event.altKey ||
                                event.ctrlKey ||
                                event.shiftKey ||
                                (event.currentTarget.target &&
                                  event.currentTarget.target !== '_self')
                              ) {
                                return;
                              }
                              event.preventDefault();
                              registered.onClick();
                            };

                            return (
                              <Link
                                key={val.name}
                                to={targetUrl}
                                replace
                                preventScrollReset
                                aria-current={val.selected ? 'true' : undefined}
                                data-available={
                                  val.available ? 'true' : 'false'
                                }
                                onClick={onSelectLink}
                                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
                                  val.selected
                                    ? 'border-ink bg-ink text-white'
                                    : 'border-border-strong bg-white text-ink hover:border-ink'
                                } ${
                                  !val.available
                                    ? 'border-dashed opacity-55'
                                    : ''
                                }`}
                              >
                                {val.name}
                                {!val.available ? (
                                  <span className="sr-only"> (Épuisé)</span>
                                ) : null}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Quantité + Bouton Ajouter au panier */}
              <div ref={mainCtaRef} className="flex items-stretch gap-3 pt-1">
                <div className="inline-flex items-center rounded-full border border-border-strong bg-white">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-12 w-11 items-center justify-center rounded-l-full text-base font-medium text-ink hover:bg-surface-subtle"
                  >
                    −
                  </button>
                  <input
                    {...register('quantity', {value: quantity})}
                    type="number"
                    min={1}
                    max={99}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQuantity(Number.isFinite(val) && val > 0 ? val : 1);
                    }}
                    aria-label="Quantité"
                    className="h-12 w-10 border-0 bg-transparent text-center text-sm font-semibold text-ink tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                    className="flex h-12 w-11 items-center justify-center rounded-r-full text-base font-medium text-ink hover:bg-surface-subtle"
                  >
                    +
                  </button>
                </div>

                <button
                  {...register('addToCart', {})}
                  disabled={!isAvailable || !selectedVariant || pending}
                  aria-busy={pending}
                  className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted"
                >
                  {pending
                    ? 'Ajout au panier…'
                    : isAvailable
                      ? 'Ajouter au panier'
                      : 'Actuellement épuisé'}
                </button>
              </div>

              {/* Erreurs éventuelles */}
              {errors.userErrors.length > 0 ||
              errors.networkErrors.length > 0 ? (
                <p role="alert" className="text-xs text-danger">
                  {errors.userErrors.map((e) => e.message).join(' ') ||
                    'Impossible d’ajouter cet article au panier. Veuillez réessayer.'}
                </p>
              ) : null}
            </form>

            {/* Click & Collect dynamique (depuis Shopify storeAvailability) */}
            {(() => {
              const pickups = (
                selectedVariant?.storeAvailability?.nodes ?? []
              )
                .filter((s) => s.available)
                .sort((a, b) => {
                  const aPrime = a.location.name
                    .toLowerCase()
                    .includes('prime market')
                    ? 0
                    : 1;
                  const bPrime = b.location.name
                    .toLowerCase()
                    .includes('prime market')
                    ? 0
                    : 1;
                  return aPrime - bPrime;
                });
              if (pickups.length === 0) return null;
              return (
                <div className="mt-5 rounded-2xl border border-border bg-surface-subtle/75 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        className="h-4 w-4 shrink-0 text-prime-blue-text"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                        />
                      </svg>
                      <p className="font-display text-xs font-semibold tracking-[0.04em] text-ink uppercase">
                        Click &amp; Collect gratuit
                      </p>
                    </div>
                    <span className="rounded-full bg-prime-yellow px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                      Marseille
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2.5">
                    {pickups.map((item) => {
                      const addr = [
                        item.location.address.address1,
                        [item.location.address.zip, item.location.address.city]
                          .filter(Boolean)
                          .join(' '),
                      ]
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <li
                          key={item.location.id}
                          className="flex items-start gap-2.5 text-xs"
                        >
                          <span
                            className="mt-1 h-2 w-2 shrink-0 rounded-full bg-success"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">
                              {item.location.name}
                              {addr ? (
                                <span className="font-normal text-ink-secondary">
                                  {' '}
                                  — {addr}
                                </span>
                              ) : null}
                            </p>
                            {item.pickUpTime ? (
                              <p className="mt-0.5 text-[11px] text-ink-muted">
                                {formatPickupTime(item.pickUpTime)}
                              </p>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })()}

            {/* Accordéons Minimalistes */}
            <div className="mt-8 divide-y divide-border border-y border-border">
              <details open className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                  <span>Description</span>
                  <span
                    aria-hidden="true"
                    className="text-ink-muted transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <div
                  className="pm-prose pt-2"
                  dangerouslySetInnerHTML={{
                    __html:
                      product.descriptionHtml ||
                      `<p>${product.description || product.title}</p>`,
                  }}
                />
              </details>

              <details className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                  <span>Livraison, Click &amp; Collect &amp; Retours</span>
                  <span
                    aria-hidden="true"
                    className="text-ink-muted transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <div className="space-y-2 pt-2 text-sm leading-relaxed text-ink-secondary">
                  <p>{STORE_CONFIG.shippingInfo}</p>
                  <p>{STORE_CONFIG.returnsInfo}</p>
                </div>
              </details>

              <details className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-ink">
                  <span>Paiement sécurisé</span>
                  <span
                    aria-hidden="true"
                    className="text-ink-muted transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pt-2 text-sm leading-relaxed text-ink-secondary">
                  {STORE_CONFIG.paymentInfo}
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>

      {/* Barre Sticky Add-to-Cart Mobile (apparaît quand le CTA principal sort de l'écran) */}
      {showStickyBar ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[var(--shadow-sticky)] backdrop-blur-md lg:hidden">
          <form
            {...addFormProps}
            className="mx-auto flex max-w-lg items-center justify-between gap-3"
          >
            <input type="hidden" {...register('merchandiseId', {})} />
            <input type="hidden" {...register('quantity', {value: quantity})} />

            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink-secondary">
                {product.title}
              </p>
              {price ? (
                <p className="font-display text-base font-bold text-ink tabular-nums">
                  {formatPrice(price)}
                </p>
              ) : null}
            </div>

            <button
              {...register('addToCart', {})}
              disabled={!isAvailable || !selectedVariant || pending}
              aria-busy={pending}
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text disabled:bg-surface-muted disabled:text-ink-muted"
            >
              {pending
                ? 'Ajout…'
                : isAvailable
                  ? 'Ajouter au panier'
                  : 'Épuisé'}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
