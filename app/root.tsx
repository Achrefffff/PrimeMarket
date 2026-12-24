import {
  createShopifyRequestContext,
  createStorefrontClient,
  gql,
  handleShopifyRedirects,
  handleShopifyRoutes,
  type ShopifyScriptsI18n,
  type ShopifyScriptsShop,
} from '@shopify/hydrogen';
import {ShopifyScripts} from '@shopify/hydrogen/react';
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useNavigate,
  useRouteError,
  useRouteLoaderData,
  type LinksFunction,
} from 'react-router';
import type {Route} from './+types/root';
import {CartDrawer} from '~/components/CartDrawer';
import {PredictiveSearchDialog} from '~/components/PredictiveSearchDialog';
import {SiteFooter, type FooterPolicy} from '~/components/SiteFooter';
import {SiteHeader, type NavCollection} from '~/components/SiteHeader';
import {AnalyticsTracker} from '~/lib/analytics';
import {CartProvider} from '~/lib/cart';
import {
  getServerShopifyHandlers,
  predictiveSearchHandlers,
} from '~/lib/cart-handlers';
import {i18n} from '~/lib/i18n';
import {routeTemplates} from '~/lib/routes';
import {
  cacheContext,
  customerSessionContext,
  envContext,
  readonlySessionContext,
  requestContextContext,
  storefrontContext,
  waitUntilContext,
} from '~/lib/server-context';
import {createCookieSessionManager} from '~/lib/session';
import {STORE_CONFIG} from '~/lib/store-config';
import type {loader as cartLoader} from './routes/cart';
import appStyles from '~/styles/app.css?url';

const ROOT_LAYOUT_QUERY = gql(`
  query RootLayoutData {
    shop {
      name
      description
      paymentSettings {
        currencyCode
      }
      privacyPolicy {
        id
        handle
        title
      }
      refundPolicy {
        id
        handle
        title
      }
      shippingPolicy {
        id
        handle
        title
      }
      termsOfService {
        id
        handle
        title
      }
    }
    collections(first: 30) {
      nodes {
        id
        handle
        title
      }
    }
  }
`);

export const links: LinksFunction = () => [
  {rel: 'icon', type: 'image/png', href: '/favicon.png'},
  {rel: 'preconnect', href: 'https://fonts.googleapis.com'},
  {
    rel: 'preconnect',
    href: 'https://fonts.gstatic.com',
    crossOrigin: 'anonymous',
  },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap',
  },
  {rel: 'stylesheet', href: appStyles},
];

export const middleware: Route.MiddlewareFunction[] = [
  async ({context, request}, next) => {
    const env = context.get(envContext);
    const cache = context.get(cacheContext);
    const waitUntil = context.get(waitUntilContext);

    const requestContext = createShopifyRequestContext({
      request,
      i18n,
    });

    const storeDomain = env.PUBLIC_STORE_DOMAIN || 'mock.shop';
    const publicStorefrontToken = env.PUBLIC_STOREFRONT_API_TOKEN || undefined;

    const storefrontClient = createStorefrontClient({
      type: 'public',
      requestContext,
      config: {
        storeDomain,
        publicStorefrontToken,
        cache,
        waitUntil,
      },
    });

    const sessionBundle = await createCookieSessionManager(
      request,
      env.SESSION_SECRET || 'prime-market-dev-secret',
    );
    const {customerSession, cartHandlers, customerAccountHandlers} =
      getServerShopifyHandlers(env);

    context.set(requestContextContext, requestContext);
    context.set(storefrontContext, storefrontClient);
    context.set(readonlySessionContext, sessionBundle.readonly);
    context.set(customerSessionContext, customerSession);

    const reqUrl = new URL(request.url);
    const isHttps =
      reqUrl.protocol === 'https:' ||
      request.headers.get('x-forwarded-proto') === 'https';

    if (
      !isHttps &&
      /^\/account\/(login|logout|authorize|refresh)(\/|$)/.test(reqUrl.pathname)
    ) {
      return new Response(null, {
        status: 302,
        headers: {Location: '/account'},
      });
    }

    const shopifyRoute =
      customerAccountHandlers && isHttps
        ? handleShopifyRoutes({
            request,
            requestContext,
            storefrontClient,
            routeTemplates,
            sessionManager: sessionBundle.writable,
            handlers: [
              cartHandlers,
              predictiveSearchHandlers,
              customerAccountHandlers,
            ],
          })
        : handleShopifyRoutes({
            request,
            requestContext,
            storefrontClient,
            routeTemplates,
            sessionManager: sessionBundle.writable,
            handlers: [cartHandlers, predictiveSearchHandlers],
          });

    if (shopifyRoute) {
      return shopifyRoute;
    }

    const response = await next();

    if (response.status === 404) {
      const redirect = await handleShopifyRedirects({
        request,
        storefrontClient,
        routeTemplates,
      });
      if (redirect) {
        return redirect;
      }
    }

    if (sessionBundle.hasPendingChanges()) {
      const committed = await sessionBundle.writable.commit?.();
      if (committed) {
        const headers = new Headers(committed);
        headers.forEach((value, key) => {
          response.headers.append(key, value);
        });
      }
    }

    requestContext.applyResponseHeaders(response.headers, response.status);
    return response;
  },
];

export async function loader({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const env = context.get(envContext);
  const requestContext = context.get(requestContextContext);

  const {data} = await storefront.graphql(ROOT_LAYOUT_QUERY);

  const subHandles = new Set<string>(STORE_CONFIG.squishySubCollectionHandles);
  const rawCollections = (data?.collections?.nodes ?? []).filter(
    (c) => c.handle !== 'frontpage' && !subHandles.has(c.handle),
  );
  const orderIndex = new Map<string, number>(
    STORE_CONFIG.featuredCollectionHandles.map((h, idx) => [h, idx]),
  );
  const collections: NavCollection[] = [...rawCollections].sort((a, b) => {
    const ai = orderIndex.get(a.handle) ?? 99;
    const bi = orderIndex.get(b.handle) ?? 99;
    return ai - bi;
  });

  const shopPolicies = [
    data?.shop?.shippingPolicy,
    data?.shop?.refundPolicy,
    data?.shop?.privacyPolicy,
    data?.shop?.termsOfService,
  ].filter((p): p is FooterPolicy => Boolean(p?.handle && p?.title));

  const shopifyShop: ShopifyScriptsShop | null =
    env.SHOP_ID && env.PUBLIC_STORE_DOMAIN
      ? {
          shopId: env.SHOP_ID,
          storefrontId: env.PUBLIC_STOREFRONT_ID || '0',
          myshopifyDomain: env.PUBLIC_STORE_DOMAIN,
        }
      : null;

  const shopifyI18n: ShopifyScriptsI18n = {
    country: requestContext.locale.country,
    language: requestContext.locale.language,
    pathPrefix: requestContext.locale.pathPrefix,
    currency: data?.shop?.paymentSettings?.currencyCode ?? 'EUR',
  };

  return {
    shopName: data?.shop?.name ?? STORE_CONFIG.brandName,
    shopDescription: data?.shop?.description ?? STORE_CONFIG.tagline,
    collections,
    policies: shopPolicies,
    shopifyShop,
    shopifyI18n,
  };
}

export function Layout({children}: {children: React.ReactNode}) {
  const data = useRouteLoaderData<typeof loader>('root');
  const navigate = useNavigate();

  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
        <Meta />
        <Links />
        {data?.shopifyShop ? (
          <ShopifyScripts
            shop={data.shopifyShop}
            i18n={data.shopifyI18n}
            routes={routeTemplates}
            navigate={(url) => {
              void navigate(url);
            }}
          />
        ) : null}
      </head>
      <body className="flex min-h-dvh flex-col bg-surface text-ink antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({loaderData}: Route.ComponentProps) {
  const cartRoute = useRouteLoaderData<typeof cartLoader>('routes/cart');

  return (
    <CartProvider initialData={cartRoute?.cartData}>
      <AnalyticsTracker />
      <SiteHeader collections={loaderData.collections} />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter
        shopName={loaderData.shopName}
        collections={loaderData.collections}
        policies={loaderData.policies}
      />
      <CartDrawer />
      <PredictiveSearchDialog />
    </CartProvider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  let status = 500;
  let title = 'Une erreur inattendue est survenue';
  let message =
    'Nous rencontrons un problème temporaire. Veuillez réessayer dans quelques instants.';

  if (isRouteErrorResponse(error)) {
    status = error.status;
    if (status === 404) {
      title = 'Page introuvable';
      message =
        'La page que vous recherchez n’existe pas ou a été déplacée.';
    } else {
      title = `Erreur ${status}`;
      message = error.statusText || message;
    }
  }

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <img
        src="/images/logo-mark.png"
        alt="Prime Market"
        className="h-14 w-14 opacity-85"
      />
      <p className="mt-6 text-xs font-semibold tracking-[0.16em] text-prime-blue-text uppercase">
        Erreur {status}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
        {message}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
        >
          Retour à l’accueil
        </Link>
        <Link
          to="/collections"
          className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-white px-6 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
        >
          Explorer le catalogue
        </Link>
      </div>
    </main>
  );
}
