import * as CAAPI from '@shopify/hydrogen/customer-account';
import {Link, redirect} from 'react-router';
import type {Route} from './+types/account';
import {formatPrice} from '~/lib/format';
import {
  customerSessionContext,
  envContext,
  readonlySessionContext,
  requestContextContext,
} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const CUSTOMER_ACCOUNT_QUERY = CAAPI.gql(`
  query CustomerProfileAndOrders {
    customer {
      firstName
      lastName
      emailAddress {
        emailAddress
      }
      orders(first: 10, sortKey: PROCESSED_AT, reverse: true) {
        nodes {
          id
          number
          processedAt
          financialStatus
          totalPrice {
            amount
            currencyCode
          }
        }
      }
    }
  }
`);

export const meta: Route.MetaFunction = () => [
  {title: `Mon compte — ${STORE_CONFIG.brandName}`},
  {name: 'robots', content: 'noindex'},
];

export async function loader({context, request}: Route.LoaderArgs) {
  const env = context.get(envContext);
  const requestContext = context.get(requestContextContext);
  const readonlySession = context.get(readonlySessionContext);
  const customerSession = context.get(customerSessionContext);

  const url = new URL(request.url);
  const isHttps =
    url.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https';

  if (!customerSession || !env.SHOP_ID || !isHttps) {
    return {
      configured: false as const,
      signedIn: false as const,
      customer: null,
      error: null as string | null,
    };
  }

  const loggedIn = await customerSession.isLoggedIn(
    readonlySession,
    requestContext,
  );
  if (!loggedIn) {
    return {
      configured: true as const,
      signedIn: false as const,
      customer: null,
      error: null as string | null,
    };
  }

  const accessToken = await customerSession.getAccessToken(
    readonlySession,
    requestContext,
  );
  if (!accessToken) {
    if (url.searchParams.get('refreshed') !== '1') {
      throw redirect('/account/refresh?return_to=/account?refreshed=1');
    }
    return {
      configured: true as const,
      signedIn: false as const,
      customer: null,
      error: 'Votre session a expiré. Veuillez vous reconnecter.',
    };
  }

  const client = CAAPI.createCustomerAccountClient({
    shopId: env.SHOP_ID,
    requestContext,
  });

  try {
    const {data, errors} = await client.graphql(CUSTOMER_ACCOUNT_QUERY, {
      accessToken,
    });
    if (errors && errors.length > 0) {
      return {
        configured: true as const,
        signedIn: true as const,
        customer: null,
        error: 'Impossible de charger votre profil pour le moment.',
      };
    }

    return {
      configured: true as const,
      signedIn: true as const,
      customer: data?.customer ?? null,
      error: null as string | null,
    };
  } catch {
    return {
      configured: true as const,
      signedIn: true as const,
      customer: null,
      error: 'Service temporairement indisponible. Réessayez dans un instant.',
    };
  }
}

export default function AccountPage({loaderData}: Route.ComponentProps) {
  if (!loaderData.signedIn) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6 lg:py-24">
        <img
          src="/images/logo-mark.png"
          alt=""
          aria-hidden="true"
          className="mx-auto h-14 w-14 opacity-85"
        />
        <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-ink">
          Mon compte
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
          Connectez-vous pour consulter l’historique de vos commandes et vos
          informations personnelles.
        </p>

        {loaderData.error ? (
          <p
            role="alert"
            className="mt-4 rounded-2xl bg-danger/5 px-4 py-3 text-xs text-danger"
          >
            {loaderData.error}
          </p>
        ) : null}

        {loaderData.configured ? (
          <div className="mt-7">
            {/* Navigation document complet requise pour la redirection OAuth Shopify */}
            <a
              href="/account/login?return_to=/account"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-8 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text"
            >
              Se connecter
            </a>
          </div>
        ) : (
          <p className="mt-6 rounded-2xl border border-border bg-surface-subtle p-4 text-xs leading-relaxed text-ink-secondary">
            La connexion au compte client Shopify nécessite une adresse sécurisée{' '}
            <strong>HTTPS</strong> : elle s’activera automatiquement dès la mise
            en ligne sur Shopify Oxygen.
          </p>
        )}

        <div className="mt-6">
          <Link
            to="/collections"
            className="text-sm font-medium text-prime-blue-text hover:underline"
          >
            Retour au catalogue
          </Link>
        </div>
      </div>
    );
  }

  const customer = loaderData.customer;
  const fullName = [customer?.firstName, customer?.lastName]
    .filter(Boolean)
    .join(' ');
  const orders = customer?.orders?.nodes ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-prime-blue-text uppercase">
            Espace client
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink">
            {fullName ? `Bonjour, ${fullName}` : 'Mon compte'}
          </h1>
          {customer?.emailAddress?.emailAddress ? (
            <p className="mt-1 text-sm text-ink-secondary">
              {customer.emailAddress.emailAddress}
            </p>
          ) : null}
        </div>

        {/* Formulaire POST natif requis par Hydrogen Customer Account logout */}
        <form method="post" action="/account/logout">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-full border border-border-strong bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-subtle"
          >
            Se déconnecter
          </button>
        </form>
      </div>

      {loaderData.error ? (
        <p
          role="alert"
          className="mt-6 rounded-2xl bg-danger/5 p-4 text-sm text-danger"
        >
          {loaderData.error}
        </p>
      ) : null}

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold text-ink">
          Mes commandes récentes
        </h2>

        {orders.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-border bg-surface-subtle p-8 text-center">
            <p className="text-sm text-ink-secondary">
              Vous n’avez pas encore passé de commande.
            </p>
            <Link
              to="/collections"
              className="mt-5 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm font-semibold text-white"
            >
              Découvrir le catalogue
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-3xl border border-border bg-white">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="font-display text-sm font-semibold text-ink">
                    Commande #{order.number}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {new Date(order.processedAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-sm font-bold text-ink tabular-nums">
                    {formatPrice(order.totalPrice)}
                  </p>
                  {order.financialStatus ? (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {order.financialStatus}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
