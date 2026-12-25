import {getStandardRoute, gql} from '@shopify/hydrogen';
import {Link} from 'react-router';
import type {Route} from './+types/home';
import {ClickCollectSection} from '~/components/ClickCollectSection';
import {HomeHero, type HomeHeroData} from '~/components/HomeHero';
import {ProductCard} from '~/components/ProductCard';
import {TikTokSection} from '~/components/TikTokSection';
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
    hero: metaobject(handle: {type: "hero_banner", handle: "accueil"}) {
      eyebrow: field(key: "eyebrow") {
        value
      }
      title: field(key: "title") {
        value
      }
      titleHighlight: field(key: "title_highlight") {
        value
      }
      subtitle: field(key: "subtitle") {
        value
      }
      buttonLabel: field(key: "button_label") {
        value
      }
      buttonLink: field(key: "button_link") {
        value
      }
      secondaryLabel: field(key: "secondary_label") {
        value
      }
      secondaryLink: field(key: "secondary_link") {
        value
      }
      image: field(key: "image") {
        reference {
          ... on MediaImage {
            image {
              url
              altText
              width
              height
            }
          }
        }
      }
      imageMobile: field(key: "image_mobile") {
        reference {
          ... on MediaImage {
            image {
              url
              altText
              width
              height
            }
          }
        }
      }
    }
    collections(first: 30) {
      nodes {
        id
        handle
        title
        description
        image {
          url
          altText
        }
        products(first: 4) {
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
    }
    tiktokCollection: collection(handle: "vu-sur-tiktok") {
      products(first: 4) {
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
    trendingProducts: products(first: 8, sortKey: BEST_SELLING) {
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

function cleanText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function safeHeroLink(
  value: string | null | undefined,
  fallback: string,
): string {
  const trimmed = value?.trim();
  if (trimmed && (trimmed.startsWith('/') || trimmed.startsWith('https://'))) {
    return trimmed;
  }
  return fallback;
}

export async function loader({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const {data} = await storefront.graphql(HOME_QUERY);

  const subHandles = new Set<string>(STORE_CONFIG.squishySubCollectionHandles);
  const allCollectionNodes = data?.collections?.nodes ?? [];
  const rawCollections = allCollectionNodes.filter(
    (c) => c.handle !== 'frontpage' && !subHandles.has(c.handle),
  );
  const orderIndex = new Map<string, number>(
    STORE_CONFIG.featuredCollectionHandles.map((h, idx) => [h, idx]),
  );
  const collections = [...rawCollections].sort((a, b) => {
    const ai = orderIndex.get(a.handle) ?? 99;
    const bi = orderIndex.get(b.handle) ?? 99;
    return ai - bi;
  });

  const subOrderIndex = new Map<string, number>(
    STORE_CONFIG.squishySubCollectionHandles.map((h, idx) => [h, idx]),
  );
  const squishySubCollections = allCollectionNodes
    .filter((c) => subHandles.has(c.handle))
    .sort(
      (a, b) =>
        (subOrderIndex.get(a.handle) ?? 99) -
        (subOrderIndex.get(b.handle) ?? 99),
    );

  // Sélection équilibrée de 8 produits phares mélangés sur tous les univers (100 % dynamique)
  const newestProducts = data?.products?.nodes ?? [];
  type HomeProduct = (typeof newestProducts)[number];
  const mixedFeatured: HomeProduct[] = [];
  const seenFeatured = new Set<string>();

  for (let round = 0; round < 3 && mixedFeatured.length < 8; round++) {
    for (const col of collections) {
      if (mixedFeatured.length >= 8) break;
      const candidate = col.products.nodes[round];
      if (
        candidate &&
        candidate.availableForSale &&
        !seenFeatured.has(candidate.id)
      ) {
        seenFeatured.add(candidate.id);
        mixedFeatured.push(candidate);
      }
    }
  }
  for (const fallbackProd of newestProducts) {
    if (mixedFeatured.length >= 8) break;
    if (!seenFeatured.has(fallbackProd.id)) {
      seenFeatured.add(fallbackProd.id);
      mixedFeatured.push(fallbackProd);
    }
  }

  const tiktokFromCol = data?.tiktokCollection?.products?.nodes ?? [];
  const fallbackTrending = (data?.trendingProducts?.nodes ?? []).filter(
    (p) => !seenFeatured.has(p.id),
  );
  const tiktokProducts =
    tiktokFromCol.length > 0
      ? tiktokFromCol.slice(0, 4)
      : (fallbackTrending.length >= 4
          ? fallbackTrending
          : (data?.trendingProducts?.nodes ?? [])
        ).slice(0, 4);

  const products = mixedFeatured;
  const metaHero = data?.hero;
  const defaults = STORE_CONFIG.hero;

  const desktopRef = metaHero?.image?.reference;
  const mobileRef = metaHero?.imageMobile?.reference;

  const hero: HomeHeroData = {
    eyebrow: cleanText(metaHero?.eyebrow?.value) ?? defaults.eyebrow,
    title: cleanText(metaHero?.title?.value) ?? defaults.title,
    titleHighlight:
      cleanText(metaHero?.titleHighlight?.value) ?? defaults.titleHighlight,
    subtitle: cleanText(metaHero?.subtitle?.value) ?? defaults.subtitle,
    buttonLabel:
      cleanText(metaHero?.buttonLabel?.value) ?? defaults.buttonLabel,
    buttonLink: safeHeroLink(metaHero?.buttonLink?.value, defaults.buttonLink),
    secondaryLabel:
      cleanText(metaHero?.secondaryLabel?.value) ?? defaults.secondaryLabel,
    secondaryLink: safeHeroLink(
      metaHero?.secondaryLink?.value,
      defaults.secondaryLink,
    ),
    image:
      desktopRef && 'image' in desktopRef && desktopRef.image
        ? desktopRef.image
        : null,
    imageMobile:
      mobileRef && 'image' in mobileRef && mobileRef.image
        ? mobileRef.image
        : null,
  };

  return {
    shopName: data?.shop?.name ?? STORE_CONFIG.brandName,
    shopDescription: data?.shop?.description ?? STORE_CONFIG.tagline,
    hero,
    collections,
    squishySubCollections,
    tiktokProducts,
    products,
  };
}

export default function HomePage({loaderData}: Route.ComponentProps) {
  const {hero, collections, squishySubCollections, tiktokProducts, products} =
    loaderData;

  const mobileQuickLinks = [
    {label: 'Squishies', to: '/collections/squishies', highlight: true},
    {label: 'Petits prix', to: '/collections/jouets?sort_by=price-ascending'},
    {label: 'Jouets & Enfants', to: '/collections/jouets'},
    {label: 'Parfums & Beauté', to: '/collections/parfums-beaute'},
    {label: 'Maison', to: '/collections/maison-rangement'},
    {label: 'Cuisine', to: '/collections/cuisine-table'},
    {label: 'Voyage', to: '/collections/voyage-quotidien'},
  ];

  return (
    <div>
      <HomeHero hero={hero} />

      {/* Raccourcis rapides 1-tap (mobile uniquement) */}
      <nav
        aria-label="Accès rapides"
        className="border-b border-border/70 bg-white md:hidden"
      >
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-3">
          {mobileQuickLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              prefetch="intent"
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors ${
                item.highlight
                  ? 'border-prime-yellow bg-prime-yellow text-ink'
                  : 'border-border bg-surface-subtle text-ink hover:border-prime-blue-text hover:text-prime-blue-text'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Grille des Collections (swipe horizontal sur mobile, grille 4 cols sur desktop) */}
      {collections.length > 0 ? (
        <section className="border-b border-border bg-[#F4F7FB]">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-20">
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

          <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-pl-4 px-4 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 lg:gap-6">
            {(() => {
              const usedCoverUrls = new Set<string>();
              return collections.map((col) => {
                let cover = col.image ?? null;
                if (!cover) {
                  const uniqueProd = col.products.nodes.find(
                    (p) =>
                      p.featuredImage?.url &&
                      !usedCoverUrls.has(p.featuredImage.url),
                  );
                  cover =
                    uniqueProd?.featuredImage ??
                    col.products.nodes[0]?.featuredImage ??
                    null;
                }
                if (cover?.url) usedCoverUrls.add(cover.url);
                const href = getStandardRoute(routeTemplates, 'collection', {
                  collectionHandle: col.handle,
                });
                const isToys = col.handle === 'jouets';

                return (
                  <Link
                    key={col.id}
                    to={href}
                    prefetch="intent"
                    className="group flex w-[46vw] max-w-[200px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-border bg-white transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)] md:w-auto md:max-w-none"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle p-3.5 sm:p-4">
                      {cover?.url ? (
                        <img
                          src={shopifyImageUrl(cover.url, 480)}
                          srcSet={shopifyImageSrcSet(cover.url, [
                            240, 480, 720,
                          ])}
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
                        <span className="absolute top-2 left-2 rounded-full bg-prime-yellow px-2.5 py-0.5 text-[10px] font-semibold text-ink sm:top-2.5 sm:left-2.5 sm:text-[11px]">
                          Enfants
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-4 sm:py-3.5">
                      <h3 className="line-clamp-1 font-display text-[13px] font-semibold text-ink group-hover:text-prime-blue-text sm:text-[15px]">
                        {col.title}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-sm text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-prime-blue-text"
                      >
                        →
                      </span>
                    </div>
                  </Link>
                );
              });
            })()}
          </div>

          {/* Mini-rayon Squishies par style (swipe horizontal fluide) */}
          {squishySubCollections.length > 0 ? (
            <div className="mt-8 border-t border-border/80 pt-6">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <span className="h-2 w-2 rounded-full bg-prime-yellow" />
                  <span>Explorer les Squishies par style</span>
                </p>
                <Link
                  to="/collections/squishies"
                  className="text-xs font-semibold text-prime-blue-text hover:underline"
                >
                  Voir tous les Squishies →
                </Link>
              </div>
              <div className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-pl-4 px-4 pb-1 sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
                {squishySubCollections.map((sub) => {
                  const thumb =
                    sub.image ?? sub.products.nodes[0]?.featuredImage ?? null;
                  return (
                    <Link
                      key={sub.id}
                      to={getStandardRoute(routeTemplates, 'collection', {
                        collectionHandle: sub.handle,
                      })}
                      prefetch="intent"
                      className="inline-flex min-h-12 shrink-0 snap-start items-center gap-2.5 rounded-full border border-border bg-white py-1.5 pr-4 pl-1.5 text-xs font-semibold text-ink shadow-2xs transition-colors hover:border-prime-blue-text hover:text-prime-blue-text"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-subtle p-1">
                        {thumb?.url ? (
                          <img
                            src={shopifyImageUrl(thumb.url, 96)}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        ) : null}
                      </span>
                      <span>{sub.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
          </div>
        </section>
      ) : null}

      {/* Section Vu sur TikTok / Arrivages tendance */}
      <TikTokSection products={tiktokProducts} />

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

            <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-pl-4 px-4 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 lg:gap-6">
              {products.map((product, idx) => (
                <div
                  key={product.id}
                  className="w-[68vw] max-w-[260px] shrink-0 snap-start md:w-auto md:max-w-none"
                >
                  <ProductCard
                    product={product}
                    viewContext="collection"
                    priority={idx < 4}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-center text-[11px] font-medium text-ink-muted md:hidden">
              Glissez horizontalement pour voir toute la sélection →
            </p>
          </div>
        </section>
      ) : null}

      {/* Bloc Click & Collect Gratuit Marseille (Prime Market & Droguy) */}
      <ClickCollectSection />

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

      {/* Bandeau de réassurance minimaliste */}
      <section className="border-t border-border bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:gap-8 lg:px-8">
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
    </div>
  );
}
