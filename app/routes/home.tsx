import {getStandardRoute, gql} from '@shopify/hydrogen';
import {Link} from 'react-router';
import type {Route} from './+types/home';
import {ProductCard} from '~/components/ProductCard';
import {shopifyImageSrcSet, shopifyImageUrl} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const HOME_QUERY = gql(`
  query HomeStorefront {
    shop {
      name
      description
    }
    collections(first: 10) {
      nodes {
        id
        handle
        title
        description
        image {
          url
          altText
        }
        products(first: 1) {
          nodes {
            featuredImage {
              url
              altText
            }
          }
        }
      }
    }
    products(first: 12, sortKey: CREATED_AT, reverse: true) {
      nodes {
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
  }
`);

export const meta: Route.MetaFunction = ({data}) => {
  const title = `${data?.shopName ?? STORE_CONFIG.brandName} — Boutique en ligne`;
  const description = data?.shopDescription || STORE_CONFIG.tagline;
  return [
    {title},
    {name: 'description', content: description},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:type', content: 'website'},
  ];
};

export async function loader({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const {data} = await storefront.graphql(HOME_QUERY);

  const rawCollections = (data?.collections?.nodes ?? []).filter(
    (c) => c.handle !== 'frontpage',
  );
  const orderIndex = new Map<string, number>(
    STORE_CONFIG.featuredCollectionHandles.map((h, idx) => [h, idx]),
  );
  const collections = [...rawCollections].sort((a, b) => {
    const ai = orderIndex.get(a.handle) ?? 99;
    const bi = orderIndex.get(b.handle) ?? 99;
    return ai - bi;
  });

  const products = data?.products?.nodes ?? [];

  return {
    shopName: data?.shop?.name ?? STORE_CONFIG.brandName,
    shopDescription: data?.shop?.description ?? STORE_CONFIG.tagline,
    collections,
    products,
  };
}

export default function HomePage({loaderData}: Route.ComponentProps) {
  const {collections, products} = loaderData;
  const heroProducts = products
    .filter((p) => p.featuredImage?.url)
    .slice(0, 3);

  return (
    <div>
      {/* Hero Minimaliste Premium */}
      <section className="border-b border-border bg-gradient-to-b from-surface-subtle via-white to-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-semibold text-ink shadow-[var(--shadow-subtle)]">
              <span className="h-2 w-2 rounded-full bg-prime-yellow ring-2 ring-prime-yellow/30" />
              Sélection Prime Market · France
            </div>

            <h1 className="mt-5 font-display text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-ink sm:text-4xl lg:text-[52px]">
              Des essentiels bien choisis,{' '}
              <span className="text-prime-blue-text">au juste prix.</span>
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-secondary sm:text-base">
              Maison, beauté, cuisine, loisirs et univers enfants : découvrez un
              catalogue pensé pour allier qualité, praticité et design épuré.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/collections"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
              >
                Explorer le catalogue
              </Link>
              <Link
                to={getStandardRoute(routeTemplates, 'collection', {
                  collectionHandle: 'jouets',
                })}
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-prime-yellow px-6 text-sm font-semibold text-ink transition-colors hover:bg-prime-yellow-hover"
              >
                Jouets &amp; Enfants
              </Link>
            </div>
          </div>

          {/* Mosaïque éditoriale dynamique alimentée par les vrais produits Shopify */}
          {heroProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6">
              {heroProducts[0] ? (
                <Link
                  to={getStandardRoute(routeTemplates, 'product', {
                    productHandle: heroProducts[0].handle,
                  })}
                  className="group relative col-span-2 aspect-[16/10] overflow-hidden rounded-3xl border border-border bg-surface-subtle p-6 transition-shadow hover:shadow-[var(--shadow-card-hover)] sm:col-span-1 sm:row-span-2 sm:aspect-auto"
                >
                  <img
                    src={shopifyImageUrl(
                      heroProducts[0].featuredImage!.url,
                      800,
                    )}
                    srcSet={shopifyImageSrcSet(
                      heroProducts[0].featuredImage!.url,
                      [320, 640, 960],
                    )}
                    sizes="(min-width: 1024px) 25vw, 90vw"
                    alt={
                      heroProducts[0].featuredImage!.altText ||
                      heroProducts[0].title
                    }
                    fetchPriority="high"
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-3 bottom-3 left-3 truncate rounded-full bg-white/92 px-3.5 py-1.5 text-xs font-medium text-ink backdrop-blur-xs">
                    {heroProducts[0].title}
                  </span>
                </Link>
              ) : null}

              {heroProducts.slice(1, 3).map((item) => (
                <Link
                  key={item.id}
                  to={getStandardRoute(routeTemplates, 'product', {
                    productHandle: item.handle,
                  })}
                  className="group relative aspect-square overflow-hidden rounded-3xl border border-border bg-surface-subtle p-4 transition-shadow hover:shadow-[var(--shadow-card-hover)]"
                >
                  <img
                    src={shopifyImageUrl(item.featuredImage!.url, 480)}
                    srcSet={shopifyImageSrcSet(
                      item.featuredImage!.url,
                      [240, 480, 640],
                    )}
                    sizes="(min-width: 1024px) 22vw, 45vw"
                    alt={item.featuredImage!.altText || item.title}
                    fetchPriority="high"
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  <span className="absolute right-2.5 bottom-2.5 left-2.5 truncate rounded-full bg-white/92 px-3 py-1 text-[11px] font-medium text-ink backdrop-blur-xs">
                    {item.title}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* Bandeau de réassurance minimaliste */}
      <section className="border-b border-border bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-7 sm:grid-cols-3 sm:px-6 lg:gap-8 lg:px-8">
          {STORE_CONFIG.pillars.map((pillar, idx) => (
            <div key={pillar.title} className="flex items-start gap-3">
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  idx % 2 === 0 ? 'bg-prime-blue' : 'bg-prime-yellow'
                }`}
              />
              <div>
                <h2 className="font-display text-sm font-semibold text-ink">
                  {pillar.title}
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Grille des Collections */}
      {collections.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-prime-blue-text uppercase sm:text-xs">
                Nos univers
              </p>
              <h2 className="mt-1.5 font-display text-[22px] font-semibold tracking-[-0.02em] text-ink sm:text-[32px]">
                Explorer par collection
              </h2>
            </div>
            <Link
              to="/collections"
              className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-prime-blue-text underline-offset-4 hover:underline"
            >
              Tout voir →
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {collections.map((col) => {
              const cover =
                col.image ?? col.products.nodes[0]?.featuredImage ?? null;
              const href = getStandardRoute(routeTemplates, 'collection', {
                collectionHandle: col.handle,
              });
              const isToys = col.handle === 'jouets';

              return (
                <Link
                  key={col.id}
                  to={href}
                  prefetch="intent"
                  className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle p-4">
                    {cover?.url ? (
                      <img
                        src={shopifyImageUrl(cover.url, 480)}
                        srcSet={shopifyImageSrcSet(cover.url, [240, 480, 720])}
                        sizes="(min-width: 1024px) 24vw, (min-width: 640px) 32vw, 46vw"
                        alt={cover.altText || col.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <img
                          src="/images/logo-mark.png"
                          alt=""
                          aria-hidden="true"
                          className="h-12 w-12 opacity-30"
                        />
                      </div>
                    )}
                    {isToys ? (
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-prime-yellow px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                        Enfants
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-3.5">
                    <h3 className="font-display text-sm font-semibold text-ink group-hover:text-prime-blue-text sm:text-[15px]">
                      {col.title}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="text-sm text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-prime-blue-text"
                    >
                      →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Dernières nouveautés produits */}
      {products.length > 0 ? (
        <section className="border-t border-border bg-surface-subtle/40">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-prime-blue-text uppercase sm:text-xs">
                  Sélection du moment
                </p>
                <h2 className="mt-1.5 font-display text-[22px] font-semibold tracking-[-0.02em] text-ink sm:text-[32px]">
                  Nos produits phares
                </h2>
              </div>
              <Link
                to="/collections"
                className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-prime-blue-text underline-offset-4 hover:underline"
              >
                Voir le catalogue →
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {products.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewContext="collection"
                  priority={idx < 4}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Bannière éditoriale épurée */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="overflow-hidden rounded-3xl bg-ink px-6 py-10 text-white sm:px-10 sm:py-14 lg:flex lg:items-center lg:justify-between lg:px-14">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-[0.16em] text-prime-yellow uppercase">
              Prime Market
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Une boutique pensée pour votre quotidien — simple, claire et
              rapide.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Tous nos articles, prix et disponibilités sont synchronisés en
              temps réel. Utilisez la recherche instantanée pour trouver un
              article en quelques secondes.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Link
              to="/search"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-prime-yellow px-6 text-sm font-semibold text-ink transition-colors hover:bg-prime-yellow-hover"
            >
              Rechercher un article
            </Link>
            <Link
              to="/collections"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Parcourir tout
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
