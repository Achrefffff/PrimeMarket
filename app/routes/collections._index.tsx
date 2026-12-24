import {getStandardRoute, gql} from '@shopify/hydrogen';
import {Link} from 'react-router';
import type {Route} from './+types/collections._index';
import {shopifyImageSrcSet, shopifyImageUrl} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const ALL_COLLECTIONS_QUERY = gql(`
  query AllCollectionsDirectory {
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
            featuredImage {
              url
              altText
            }
          }
        }
      }
    }
  }
`);

export const meta: Route.MetaFunction = () => [
  {title: `Collections — ${STORE_CONFIG.brandName}`},
  {
    name: 'description',
    content:
      'Parcourez toutes les collections Prime Market : Parfums & Beauté, Maison & Rangement, Cuisine & Table, Fête & Loisirs, Voyage & Quotidien et Jouets & Enfants.',
  },
];

export async function loader({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const {data} = await storefront.graphql(ALL_COLLECTIONS_QUERY);

  const subHandles = new Set<string>(STORE_CONFIG.squishySubCollectionHandles);
  const raw = (data?.collections?.nodes ?? []).filter(
    (c) => c.handle !== 'frontpage' && !subHandles.has(c.handle),
  );
  const orderIndex = new Map<string, number>(
    STORE_CONFIG.featuredCollectionHandles.map((h, idx) => [h, idx]),
  );
  const collections = [...raw].sort((a, b) => {
    const ai = orderIndex.get(a.handle) ?? 99;
    const bi = orderIndex.get(b.handle) ?? 99;
    return ai - bi;
  });

  return {collections};
}

export default function CollectionsIndexPage({
  loaderData,
}: Route.ComponentProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-prime-blue-text uppercase sm:text-xs">
          Catalogue
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Toutes nos collections
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary sm:text-base">
          Choisissez un univers pour filtrer et découvrir nos articles
          disponibles.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {(() => {
          const usedCoverUrls = new Set<string>();
          return loaderData.collections.map((col) => {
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

            return (
              <Link
                key={col.id}
                to={href}
                prefetch="intent"
                className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-white transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="aspect-[16/11] w-full overflow-hidden bg-surface-subtle p-6">
                  {cover?.url ? (
                    <img
                      src={shopifyImageUrl(cover.url, 640)}
                      srcSet={shopifyImageSrcSet(cover.url, [320, 640, 960])}
                      sizes="(min-width: 1024px) 32vw, (min-width: 640px) 48vw, 94vw"
                      alt={cover.altText || col.title}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <img
                        src="/images/logo-mark.png"
                        alt=""
                        aria-hidden="true"
                        className="h-14 w-14 opacity-30"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink group-hover:text-prime-blue-text">
                      {col.title}
                    </h2>
                    {col.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-ink-secondary">
                        {col.description}
                      </p>
                    ) : null}
                  </div>
                  <span className="mt-4 inline-flex items-center text-sm font-semibold text-prime-blue-text">
                    Découvrir →
                  </span>
                </div>
              </Link>
            );
          });
        })()}
      </div>
    </div>
  );
}
