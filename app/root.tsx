import {
  createCartServerHandlers,
  createPredictiveSearchServerHandlers,
  createShopifyRequestContext,
  createStorefrontClient,
  handleShopifyRedirects,
  handleShopifyRoutes,
} from '@shopify/hydrogen';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  type LinksFunction,
} from 'react-router';
import type {Route} from './+types/root';
import {i18n} from '~/lib/i18n';
import {routeTemplates} from '~/lib/routes';
import {
  cacheContext,
  envContext,
  requestContextContext,
  storefrontContext,
  waitUntilContext,
} from '~/lib/server-context';
import appStyles from '~/styles/app.css?url';

const cartHandlers = createCartServerHandlers();
const predictiveSearchHandlers = createPredictiveSearchServerHandlers();

export const links: LinksFunction = () => [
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

    context.set(requestContextContext, requestContext);
    context.set(storefrontContext, storefrontClient);

    const shopifyRoute = handleShopifyRoutes({
      request,
      requestContext,
      storefrontClient,
      routeTemplates,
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

    requestContext.applyResponseHeaders(response.headers, response.status);
    return response;
  },
];

export function Layout({children}: {children: React.ReactNode}) {
  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="bg-white text-[#0B1F3A] antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
