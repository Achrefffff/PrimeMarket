import {getStandardRoute, gql} from '@shopify/hydrogen';
import {Link} from 'react-router';
import type {Route} from './+types/policies._index';
import {formatPolicyTitle} from '~/lib/format';
import {routeTemplates} from '~/lib/routes';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const POLICIES_INDEX_QUERY = gql(`
  query ShopPoliciesIndex {
    shop {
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
  }
`);

export const meta: Route.MetaFunction = () => [
  {title: `Informations légales — ${STORE_CONFIG.brandName}`},
];

export async function loader({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const {data} = await storefront.graphql(POLICIES_INDEX_QUERY);

  const policies = [
    data?.shop?.shippingPolicy,
    data?.shop?.refundPolicy,
    data?.shop?.privacyPolicy,
    data?.shop?.termsOfService,
  ].filter((p): p is {id: string; handle: string; title: string} =>
    Boolean(p?.handle),
  );

  return {policies};
}

export default function PoliciesIndexPage({loaderData}: Route.ComponentProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
        Informations légales &amp; Politiques
      </h1>
      {loaderData.policies.length === 0 ? (
        <p className="mt-4 text-sm text-ink-secondary">
          Les politiques légales seront publiées prochainement dans les
          paramètres Shopify de la boutique.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-3xl border border-border bg-white">
          {loaderData.policies.map((policy) => (
            <li key={policy.id}>
              <Link
                to={getStandardRoute(routeTemplates, 'policy', {
                  policyHandle: policy.handle,
                })}
                className="flex min-h-14 items-center justify-between px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle hover:text-prime-blue-text"
              >
                <span>{formatPolicyTitle(policy.handle, policy.title)}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
