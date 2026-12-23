import {getStandardRoute, gql} from '@shopify/hydrogen';
import type {Route} from './+types/sitemap';
import {routeTemplates} from '~/lib/routes';
import {storefrontContext} from '~/lib/server-context';

const SITEMAP_QUERY = gql(`
  query SitemapEntries {
    collections(first: 100) {
      nodes {
        handle
        updatedAt
      }
    }
    products(first: 250) {
      nodes {
        handle
        updatedAt
      }
    }
  }
`);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function loader({context, request}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const origin = new URL(request.url).origin;
  const {data} = await storefront.graphql(SITEMAP_QUERY);

  const urls: Array<{loc: string; lastmod?: string}> = [
    {loc: `${origin}/`},
    {loc: `${origin}/collections`},
  ];

  for (const col of data?.collections?.nodes ?? []) {
    if (col.handle === 'frontpage') continue;
    const path = getStandardRoute(routeTemplates, 'collection', {
      collectionHandle: col.handle,
    });
    urls.push({loc: `${origin}${path}`, lastmod: col.updatedAt});
  }

  for (const prod of data?.products?.nodes ?? []) {
    const path = getStandardRoute(routeTemplates, 'product', {
      productHandle: prod.handle,
    });
    urls.push({loc: `${origin}${path}`, lastmod: prod.updatedAt});
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) =>
      u.lastmod
        ? `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${escapeXml(u.lastmod)}</lastmod></url>`
        : `  <url><loc>${escapeXml(u.loc)}</loc></url>`,
    ),
    '</urlset>',
  ].join('\n');

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
