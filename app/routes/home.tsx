import {gql} from '@shopify/hydrogen';
import type {Route} from './+types/home';
import {storefrontContext} from '~/lib/server-context';

const SHOP_QUERY = gql(`
  query HomeShopInfo {
    shop {
      name
      description
    }
  }
`);

export async function loader({context}: Route.LoaderArgs) {
  const storefront = context.get(storefrontContext);
  const {data} = await storefront.graphql(SHOP_QUERY);
  return {
    shopName: data?.shop?.name ?? 'Prime Market',
    shopDescription: data?.shop?.description ?? null,
  };
}

export default function HomePage({loaderData}: Route.ComponentProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-semibold tracking-[0.2em] text-[#0077CC] uppercase">
        Prime Market · Hydrogen 2026.10
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-[#0B1F3A]">
        {loaderData.shopName}
      </h1>
      <p className="mt-3 text-base text-slate-600">
        {loaderData.shopDescription ??
          'Storefront initialisé et prêt pour la liaison Shopify.'}
      </p>
    </main>
  );
}
