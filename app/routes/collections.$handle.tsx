import {
  getFilterRemovalUrl,
  getSortByValue,
  getStandardRoute,
  gql,
  isFilterInputActive,
  parseCollectionParams,
  serializeCollectionParams,
  type AvailableFilter,
  type CollectionState,
  type ProductFilter,
} from '@shopify/hydrogen';
import {
  CollectionProvider,
  useCollection,
  useCollectionForm,
} from '@shopify/hydrogen/react';
import type {ProductFilter as StorefrontApiProductFilter} from '@shopify/hydrogen/storefront-api-types';
import {useEffect, useRef, type ChangeEvent} from 'react';
import {Link, useNavigate, useSearchParams} from 'react-router';
import type {Route} from './+types/collections.$handle';
import {ProductCard, type ProductCardData} from '~/components/ProductCard';
import {AnalyticsEvent, getAnalytics} from '~/lib/analytics';
import {routeTemplates} from '~/lib/routes';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const COLLECTION_QUERY = gql(`
  query CollectionByHandle(
    $handle: String!
    $first: Int
    $after: String
    $filters: [ProductFilter!]
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
  ) {
    shop {
      paymentSettings {
        currencyCode
      }
    }
    allCollections: collections(first: 30) {
      nodes {
        id
        handle
        title
      }
    }
    collection(handle: $handle) {
      id
      handle
      title
      description
      seo {
        title
        description
      }
      products(
        first: $first
        after: $after
        filters: $filters
        sortKey: $sortKey
        reverse: $reverse
      ) {
        filters {
          id
          label
          type
          values {
            id
            label
            count
            input
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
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
`);

const COLLECTION_SORT_OPTIONS = [
  {label: 'Mis en avant', value: getSortByValue('COLLECTION_DEFAULT', false)},
  {label: 'Meilleures ventes', value: getSortByValue('BEST_SELLING', false)},
  {label: 'Nouveautés', value: getSortByValue('CREATED', true)},
  {label: 'Prix croissant', value: getSortByValue('PRICE', false)},
  {label: 'Prix décroissant', value: getSortByValue('PRICE', true)},
  {label: 'Alphabétique (A–Z)', value: getSortByValue('TITLE', false)},
];

export const meta: Route.MetaFunction = ({data}) => {
  if (!data?.collection) {
    return [{title: `Collection introuvable — ${STORE_CONFIG.brandName}`}];
  }
  const title = `${data.collection.seo?.title || data.collection.title} — ${STORE_CONFIG.brandName}`;
  const description =
    data.collection.seo?.description ||
    data.collection.description ||
    `Découvrez la collection ${data.collection.title} sur ${STORE_CONFIG.brandName}.`;
  return [
    {title},
    {name: 'description', content: description},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
  ];
};

export async function loader({context, params, request}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const url = new URL(request.url);
  const browse = parseCollectionParams(url.searchParams);
  const after = url.searchParams.get('after') || undefined;

  const {data} = await storefront.graphql(COLLECTION_QUERY, {
    variables: {
      handle: params.handle,
      first: 24,
      after,
      filters:
        browse.filters.length > 0
          ? (browse.filters as StorefrontApiProductFilter[])
          : undefined,
      sortKey: browse.sortKey,
      reverse: browse.reverse || undefined,
    },
  });

  if (!data?.collection) {
    throw new Response('Collection introuvable', {status: 404});
  }

  const subOrder = new Map<string, number>(
    STORE_CONFIG.squishySubCollectionHandles.map((h, i) => [h, i]),
  );
  const squishySubCollections = (data.allCollections?.nodes ?? [])
    .filter((c) => subOrder.has(c.handle))
    .sort((a, b) => (subOrder.get(a.handle) ?? 99) - (subOrder.get(b.handle) ?? 99));

  return {
    origin: url.origin,
    collection: data.collection,
    squishySubCollections,
    products: data.collection.products.nodes,
    pageInfo: data.collection.products.pageInfo,
    availableFilters: data.collection.products.filters as AvailableFilter[],
    currencyCode: data.shop.paymentSettings.currencyCode,
    dataSearch: url.searchParams.toString(),
  };
}

export default function CollectionRoute({loaderData}: Route.ComponentProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {collection, products} = loaderData;

  useEffect(() => {
    getAnalytics()?.publish(AnalyticsEvent.COLLECTION_VIEWED, {
      collection: {
        id: collection.id,
        handle: collection.handle,
      },
      url: window.location.href,
    });
  }, [collection.id, collection.handle]);

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Accueil',
        item: `${loaderData.origin}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Collections',
        item: `${loaderData.origin}/collections`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: collection.title,
        item: `${loaderData.origin}${getStandardRoute(routeTemplates, 'collection', {collectionHandle: collection.handle})}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(breadcrumbJsonLd)}}
      />
      <CollectionProvider
        data={{
          id: collection.id,
          handle: collection.handle,
          productsCount: products.length,
          dataSearch: loaderData.dataSearch,
        }}
        urlSearch={searchParams.toString()}
        onChange={(search, strategy) => {
          void navigate(
            {search},
            {replace: strategy === 'replace', preventScrollReset: true},
          );
        }}
      >
        <CollectionContent
          collection={collection}
          squishySubCollections={loaderData.squishySubCollections}
          products={products}
          availableFilters={loaderData.availableFilters}
          pageInfo={loaderData.pageInfo}
        />
      </CollectionProvider>
    </>
  );
}

function currentSortValue(state: CollectionState): string {
  return getSortByValue(state.sortKey ?? 'COLLECTION_DEFAULT', state.reverse);
}

function parseFilterJson(input: string): ProductFilter | null {
  try {
    return JSON.parse(input) as ProductFilter;
  } catch {
    return null;
  }
}

function getCheckboxParam(input: string): {name: string; value: string} | null {
  const parsed = parseFilterJson(input);
  if (!parsed) return null;
  const params = serializeCollectionParams({
    filters: [parsed],
    sortKey: undefined,
    reverse: false,
  });
  const first = params.entries().next();
  if (first.done) return null;
  return {name: first.value[0], value: first.value[1]};
}

function requestFormSubmit(
  event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
) {
  event.currentTarget.form?.requestSubmit();
}

function CollectionContent({
  collection,
  squishySubCollections,
  products,
  availableFilters,
  pageInfo,
}: {
  collection: {id: string; handle: string; title: string; description: string};
  squishySubCollections: Array<{id: string; handle: string; title: string}>;
  products: ProductCardData[];
  availableFilters: AvailableFilter[];
  pageInfo: {hasNextPage: boolean; endCursor?: string | null};
}) {
  const state = useCollection();
  const {formProps} = useCollectionForm();
  const [searchParams] = useSearchParams();
  const filterDialogRef = useRef<HTMLDialogElement>(null);

  const isLoading = state.status === 'loading';
  const collectionPath = getStandardRoute(routeTemplates, 'collection', {
    collectionHandle: collection.handle,
  });

  const isSquishySub = squishySubCollections.some(
    (s) => s.handle === collection.handle,
  );
  const showSquishyNav =
    squishySubCollections.length > 0 &&
    (collection.handle === 'squishies' ||
      collection.handle === 'jouets' ||
      isSquishySub);

  const listFilters = availableFilters.filter((f) => f.type === 'LIST');

  // Collect active filter pills for easy 1-tap removal
  const activeFilterPills = listFilters.flatMap((filter) =>
    filter.values
      .filter((val) => isFilterInputActive(state.filters, val.input))
      .map((val) => {
        const parsed = parseFilterJson(val.input);
        const query = parsed ? getFilterRemovalUrl(searchParams, parsed) : '?';
        return {
          key: val.id,
          label: `${filter.label} : ${val.label}`,
          removalUrl:
            query && query !== '?' ? `${collectionPath}${query}` : collectionPath,
        };
      }),
  );

  const nextParams = new URLSearchParams(searchParams);
  if (pageInfo.endCursor) {
    nextParams.set('after', pageInfo.endCursor);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
      {/* Fil d'Ariane */}
      <nav aria-label="Fil d’Ariane" className="mb-4 text-xs text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to="/" className="hover:text-prime-blue-text">
              Accueil
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/collections" className="hover:text-prime-blue-text">
              Collections
            </Link>
          </li>
          {isSquishySub ? (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  to={getStandardRoute(routeTemplates, 'collection', {
                    collectionHandle: 'squishies',
                  })}
                  className="hover:text-prime-blue-text"
                >
                  Squishies
                </Link>
              </li>
            </>
          ) : null}
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-ink">
            {collection.title}
          </li>
        </ol>
      </nav>

      {/* En-tête Collection */}
      <div className="border-b border-border pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {collection.title}
        </h1>
        {collection.description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            {collection.description}
          </p>
        ) : null}

        {/* Sous-catégories Squishies cliquables */}
        {showSquishyNav ? (
          <nav
            aria-label="Catégories Squishies"
            className="mt-5 flex flex-wrap items-center gap-2"
          >
            <Link
              to={getStandardRoute(routeTemplates, 'collection', {
                collectionHandle: 'squishies',
              })}
              prefetch="intent"
              aria-current={collection.handle === 'squishies' ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-semibold transition-colors sm:text-sm ${
                collection.handle === 'squishies'
                  ? 'border-ink bg-ink text-white'
                  : 'border-prime-yellow bg-prime-yellow/25 text-ink hover:bg-prime-yellow'
              }`}
            >
              Tous les Squishies
            </Link>
            {squishySubCollections.map((sub) => {
              const active = sub.handle === collection.handle;
              return (
                <Link
                  key={sub.id}
                  to={getStandardRoute(routeTemplates, 'collection', {
                    collectionHandle: sub.handle,
                  })}
                  prefetch="intent"
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors sm:text-sm ${
                    active
                      ? 'border-ink bg-ink text-white'
                      : 'border-border bg-white text-ink-secondary hover:border-prime-blue-text hover:text-prime-blue-text'
                  }`}
                >
                  {sub.title}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>

      {/* Barre de tri & filtres */}
      <form
        {...formProps()}
        method="get"
        action={collectionPath}
        className="mt-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {listFilters.length > 0 ? (
              <button
                type="button"
                onClick={() => filterDialogRef.current?.showModal()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong bg-white px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
                  />
                </svg>
                Filtres
                {activeFilterPills.length > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-prime-yellow px-1.5 text-[11px] font-bold text-ink">
                    {activeFilterPills.length}
                  </span>
                ) : null}
              </button>
            ) : null}

            <span className="text-sm text-ink-muted tabular-nums">
              {products.length} article{products.length > 1 ? 's' : ''}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="collection-sort"
              className="text-xs font-medium text-ink-muted sm:text-sm"
            >
              Trier :
            </label>
            <select
              id="collection-sort"
              name="sort_by"
              value={currentSortValue(state)}
              onChange={requestFormSubmit}
              className="min-h-11 rounded-full border border-border-strong bg-white px-4 pr-8 text-sm font-medium text-ink focus:border-prime-blue-text focus:outline-none"
            >
              {COLLECTION_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <noscript>
              <button
                type="submit"
                className="min-h-11 rounded-full bg-ink px-4 text-sm font-medium text-white"
              >
                Appliquer
              </button>
            </noscript>
          </div>
        </div>

        {/* Pilules de filtres actifs */}
        {activeFilterPills.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeFilterPills.map((pill) => (
              <Link
                key={pill.key}
                to={pill.removalUrl}
                preventScrollReset
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-prime-blue-soft px-3.5 text-xs font-medium text-prime-blue-text hover:bg-prime-blue/20"
              >
                <span>{pill.label}</span>
                <span aria-hidden="true">×</span>
              </Link>
            ))}
            <Link
              to={collectionPath}
              preventScrollReset
              className="inline-flex min-h-9 items-center px-2 text-xs font-medium text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Tout effacer
            </Link>
          </div>
        ) : null}

        {/* Tiroir Filtres (<dialog>) */}
        <dialog
          ref={filterDialogRef}
          aria-labelledby="filter-dialog-title"
          closedby="any"
          className="pm-drawer-left"
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2
              id="filter-dialog-title"
              className="font-display text-lg font-semibold text-ink"
            >
              Filtres
            </h2>
            <button
              type="button"
              onClick={() => filterDialogRef.current?.close()}
              aria-label="Fermer les filtres"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-secondary hover:bg-surface-subtle hover:text-ink"
            >
              ×
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
            {listFilters.map((filter) => (
              <fieldset key={filter.id}>
                <legend className="text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">
                  {filter.label}
                </legend>
                <div className="mt-3 space-y-1">
                  {filter.values.map((val) => {
                    const checked = isFilterInputActive(
                      state.filters,
                      val.input,
                    );
                    const param = getCheckboxParam(val.input);
                    if (!param) return null;
                    return (
                      <label
                        key={val.id}
                        className="flex min-h-11 cursor-pointer items-center justify-between rounded-xl px-2 hover:bg-surface-subtle"
                      >
                        <span className="flex items-center gap-3 text-sm text-ink">
                          <input
                            type="checkbox"
                            name={param.name}
                            value={param.value}
                            checked={checked}
                            onChange={requestFormSubmit}
                            className="h-4 w-4 rounded border-border-strong accent-ink"
                          />
                          <span>{val.label}</span>
                        </span>
                        <span className="text-xs text-ink-muted tabular-nums">
                          ({val.count})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="border-t border-border p-4">
            <button
              type="button"
              onClick={() => filterDialogRef.current?.close()}
              className="flex min-h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-semibold text-white"
            >
              Voir les résultats
            </button>
          </div>
        </dialog>
      </form>

      {/* Grille Produits */}
      {products.length > 0 ? (
        <div
          className={`mt-8 grid grid-cols-2 gap-3 transition-opacity sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 ${
            isLoading ? 'opacity-60' : 'opacity-100'
          }`}
        >
          {products.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              viewContext="collection"
              priority={idx < 4}
            />
          ))}
        </div>
      ) : (
        <div className="mt-14 rounded-3xl border border-border bg-surface-subtle p-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            Aucun produit trouvé
          </p>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Essayez d’ajuster vos filtres ou revenez très vite pour nos
            prochaines arrivées.
          </p>
          <Link
            to="/collections"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white"
          >
            Voir toutes les collections
          </Link>
        </div>
      )}

      {/* Pagination cursor */}
      {pageInfo.hasNextPage && pageInfo.endCursor ? (
        <div className="mt-10 flex justify-center">
          <Link
            to={`${collectionPath}?${nextParams.toString()}`}
            className="inline-flex min-h-12 items-center rounded-full border border-border-strong bg-white px-8 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
          >
            Page suivante →
          </Link>
        </div>
      ) : null}
    </div>
  );
}
