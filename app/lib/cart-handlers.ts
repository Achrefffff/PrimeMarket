import {
  createCartServerHandlers,
  createPredictiveSearchServerHandlers,
  gql,
} from '@shopify/hydrogen';
import {
  createCustomerAccountServerHandlers,
  createCustomerSession,
  type CustomerSession,
} from '@shopify/hydrogen/customer-account';

const cartFragment = gql(`
  fragment CartFragment on Cart {
    lines(first: 250) {
      nodes {
        merchandise {
          ... on ProductVariant {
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

const predictiveSearchFragments = {
  product: gql(`
    fragment PredictiveSearchProductFragment on Product {
      vendor
      availableForSale
    }
  `),
};

export const baseCartHandlers = createCartServerHandlers({
  fragment: cartFragment,
});

export const predictiveSearchHandlers = createPredictiveSearchServerHandlers({
  fragments: predictiveSearchFragments,
});

export type PrimeCartHandlers = typeof baseCartHandlers;
export type PrimePredictiveSearchHandlers = typeof predictiveSearchHandlers;

function buildCustomerHandlers(
  shopId: string,
  clientId: string,
  customerAccountApiUrl?: string,
) {
  const customerSession = createCustomerSession({
    shopId,
    customerAccountApiClientId: clientId,
    ...(customerAccountApiUrl ? {customerAccountApiUrl} : {}),
  });

  const cartHandlers = createCartServerHandlers({
    fragment: cartFragment,
    customerSession,
  });

  const customerAccountHandlers = createCustomerAccountServerHandlers({
    customerSession,
    cartServerHandlers: cartHandlers,
  });

  return {customerSession, cartHandlers, customerAccountHandlers};
}

let cachedKey: string | null = null;
let cachedBundle: ReturnType<typeof buildCustomerHandlers> | null = null;

/**
 * Retourne les handlers synchronisés Cart <-> Customer Account dès que SHOP_ID
 * et PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID sont configurés dans Oxygen / .env.
 */
export function getServerShopifyHandlers(env: Env) {
  const shopId = env.SHOP_ID?.trim();
  const clientId = env.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID?.trim();

  if (!shopId || !clientId) {
    return {
      customerSession: null as CustomerSession | null,
      cartHandlers: baseCartHandlers,
      customerAccountHandlers: null,
    };
  }

  const key = `${shopId}:${clientId}:${env.PUBLIC_CUSTOMER_ACCOUNT_API_URL ?? ''}`;
  if (cachedBundle && cachedKey === key) {
    return cachedBundle;
  }

  cachedKey = key;
  cachedBundle = buildCustomerHandlers(
    shopId,
    clientId,
    env.PUBLIC_CUSTOMER_ACCOUNT_API_URL,
  );
  return cachedBundle;
}
