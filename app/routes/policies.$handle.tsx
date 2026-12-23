import {gql} from '@shopify/hydrogen';
import {Link} from 'react-router';
import type {Route} from './+types/policies.$handle';
import {formatPolicyTitle} from '~/lib/format';
import {storefrontContext} from '~/lib/server-context';
import {STORE_CONFIG} from '~/lib/store-config';

const SHOP_POLICIES_DETAIL_QUERY = gql(`
  query ShopPoliciesDetail {
    shop {
      privacyPolicy {
        id
        handle
        title
        body
      }
      refundPolicy {
        id
        handle
        title
        body
      }
      shippingPolicy {
        id
        handle
        title
        body
      }
      termsOfService {
        id
        handle
        title
        body
      }
    }
  }
`);

export const meta: Route.MetaFunction = ({data}) => [
  {
    title: data?.policy
      ? `${formatPolicyTitle(data.policy.handle, data.policy.title)} — ${STORE_CONFIG.brandName}`
      : `Politique introuvable — ${STORE_CONFIG.brandName}`,
  },
];

export async function loader({context, params}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const {data} = await storefront.graphql(SHOP_POLICIES_DETAIL_QUERY);

  const all = [
    data?.shop?.privacyPolicy,
    data?.shop?.refundPolicy,
    data?.shop?.shippingPolicy,
    data?.shop?.termsOfService,
  ].filter(Boolean);

  const policy = all.find((p) => p?.handle === params.handle);
  if (!policy) {
    throw new Response('Politique introuvable', {status: 404});
  }

  return {policy};
}

export default function PolicyDetailPage({loaderData}: Route.ComponentProps) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        to="/policies"
        className="inline-flex min-h-11 items-center text-sm font-medium text-prime-blue-text hover:underline"
      >
        ← Toutes les politiques
      </Link>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
        {formatPolicyTitle(loaderData.policy.handle, loaderData.policy.title)}
      </h1>
      <div
        className="pm-prose mt-6"
        dangerouslySetInnerHTML={{__html: loaderData.policy.body}}
      />
    </article>
  );
}
