import {
  getSortByValue,
  gql,
  parseCollectionParams,
  type CollectionState,
} from '@shopify/hydrogen';
import {
  CollectionProvider,
  useCollection,
  useCollectionForm,
} from '@shopify/hydrogen/react';
import type {
  ProductFilter as StorefrontApiProductFilter,
  SearchSortKeys,
} from '@shopify/hydrogen/storefront-api-types';
import {useEffect, type ChangeEvent} from 'react';
import {Link, useNavigate, useSearchParams} from 'react-router';
import type {Route} from './+types/search';
import {ProductCard, type ProductCardData} from '~/components/ProductCard';
import {AnalyticsEvent, getAnalytics} from '~/lib/analytics';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const SEARCH_PRODUCTS_QUERY = gql(`
  query SearchProducts(
    $query: String!
    $first: Int
    $after: String
    $sortKey: SearchSortKeys
    $reverse: Boolean
    $productFilters: [ProductFilter!]
  ) {
    search(
      query: $query
      types: [PRODUCT]
      first: $first
      after: $after
      sortKey: $sortKey
      reverse: $reverse
      productFilters: $productFilters
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        ... on Product {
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

const SEARCH_SORT_OPTIONS = [
  {label: 'Pertinence', value: getSortByValue('RELEVANCE', false)},
  {label: 'Prix croissant', value: getSortByValue('PRICE', false)},
  {label: 'Prix décroissant', value: getSortByValue('PRICE', true)},
];

export const meta: Route.MetaFunction = ({data}) => {
  const term = data?.term?.trim();
  return [
    {
      title: term
        ? `Recherche « ${term} » — ${STORE_CONFIG.brandName}`
        : `Rechercher — ${STORE_CONFIG.brandName}`,
    },
    {name: 'robots', content: 'noindex'},
  ];
};

export async function loader({context, request}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const url = new URL(request.url);
  const term = (url.searchParams.get('q') ?? '').trim();
  const after = url.searchParams.get('after') || undefined;
  const browse = parseCollectionParams(url.searchParams);

  if (!term) {
    return {
      term: '',
      products: [] as ProductCardData[],
      totalCount: undefined as number | undefined,
      pageInfo: {hasNextPage: false, endCursor: null as string | null},
      dataSearch: url.searchParams.toString(),
    };
  }

  const sortKey: SearchSortKeys =
    browse.sortKey === 'PRICE' ? 'PRICE' : 'RELEVANCE';

  const {data} = await storefront.graphql(SEARCH_PRODUCTS_QUERY, {
    variables: {
      query: term,
      first: 24,
      after,
      sortKey,
      reverse: sortKey === 'PRICE' ? browse.reverse || undefined : undefined,
      productFilters:
        browse.filters.length > 0
          ? (browse.filters as StorefrontApiProductFilter[])
          : undefined,
    },
  });

  const nodes: ProductCardData[] = [];
  for (const node of data?.search?.nodes ?? []) {
    if (node && 'id' in node && 'handle' in node && 'priceRange' in node) {
      nodes.push(node);
    }
  }

  return {
    term,
    products: nodes,
    totalCount: data?.search?.totalCount ?? 0,
    pageInfo: data?.search?.pageInfo ?? {hasNextPage: false, endCursor: null},
    dataSearch: url.searchParams.toString(),
  };
}

export default function SearchRoute({loaderData}: Route.ComponentProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (!loaderData.term) return;
    getAnalytics()?.publish(AnalyticsEvent.SEARCH_VIEWED, {
      searchTerm: loaderData.term,
      url: window.location.href,
    });
  }, [loaderData.term]);

  return (
    <CollectionProvider
      data={{
        totalCount: loaderData.totalCount,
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
      <SearchContent
        term={loaderData.term}
        products={loaderData.products}
        totalCount={loaderData.totalCount}
        pageInfo={loaderData.pageInfo}
      />
    </CollectionProvider>
  );
}

function currentSearchSort(state: CollectionState): string {
  return state.sortKey === 'PRICE'
    ? getSortByValue('PRICE', state.reverse)
    : getSortByValue('RELEVANCE', false);
}

function SearchContent({
  term,
  products,
  totalCount,
  pageInfo,
}: {
  term: string;
  products: ProductCardData[];
  totalCount: number | undefined;
  pageInfo: {hasNextPage: boolean; endCursor?: string | null};
}) {
  const state = useCollection();
  const {formProps} = useCollectionForm();
  const [searchParams] = useSearchParams();
  const isLoading = state.status === 'loading';

  const nextParams = new URLSearchParams(searchParams);
  if (pageInfo.endCursor) {
    nextParams.set('after', pageInfo.endCursor);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-prime-blue-text uppercase sm:text-xs">
          Recherche
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {term ? `Résultats pour « ${term} »` : 'Rechercher dans la boutique'}
        </h1>
      </div>

      <form
        {...formProps()}
        method="get"
        action="/search"
        role="search"
        className="mx-auto mt-7 max-w-2xl"
      >
        <div className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={term}
            placeholder="Parfum, valise, gourde, cuisine, Noël…"
            aria-label="Rechercher un produit"
            className="min-h-12 flex-1 rounded-full border border-border-strong bg-white px-5 text-base text-ink placeholder:text-ink-muted focus:border-prime-blue-text focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
          >
            Rechercher
          </button>
        </div>

        {term && totalCount !== undefined ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <p className="text-sm text-ink-muted tabular-nums">
              {totalCount} résultat{totalCount > 1 ? 's' : ''}
            </p>
            <div className="flex items-center gap-2">
              <label
                htmlFor="search-sort"
                className="text-xs font-medium text-ink-muted sm:text-sm"
              >
                Trier :
              </label>
              <select
                id="search-sort"
                name="sort_by"
                value={currentSearchSort(state)}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  e.currentTarget.form?.requestSubmit()
                }
                className="min-h-11 rounded-full border border-border-strong bg-white px-4 text-sm font-medium text-ink focus:border-prime-blue-text focus:outline-none"
              >
                {SEARCH_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}
      </form>

      {term ? (
        products.length > 0 ? (
          <div
            className={`mt-8 grid grid-cols-2 gap-3 transition-opacity sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 ${
              isLoading ? 'opacity-60' : 'opacity-100'
            }`}
          >
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                viewContext="search"
              />
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-12 max-w-lg rounded-3xl border border-border bg-surface-subtle p-10 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              Aucun produit trouvé pour « {term} »
            </p>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Vérifiez l’orthographe ou explorez nos collections ci-dessous.
            </p>
            <Link
              to="/collections"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white"
            >
              Voir toutes les collections
            </Link>
          </div>
        )
      ) : null}

      {pageInfo.hasNextPage && pageInfo.endCursor ? (
        <div className="mt-10 flex justify-center">
          <Link
            to={`/search?${nextParams.toString()}`}
            className="inline-flex min-h-12 items-center rounded-full border border-border-strong bg-white px-8 text-sm font-semibold text-ink hover:bg-surface-subtle"
          >
            Résultats suivants →
          </Link>
        </div>
      ) : null}
    </div>
  );
}
