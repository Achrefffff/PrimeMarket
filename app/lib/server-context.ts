import type {
  CacheInstance,
  ShopifyRequestContext,
  StorefrontClient,
} from '@shopify/hydrogen';
import type {
  CustomerSession,
  ReadonlyCustomerSessionManager,
} from '@shopify/hydrogen/customer-account';
import {createContext} from 'react-router';
import type {RouterContextProvider} from 'react-router';

export const envContext = createContext<Env>();
export const waitUntilContext = createContext<ExecutionContext['waitUntil']>();
export const cacheContext = createContext<CacheInstance>();
export const requestContextContext = createContext<ShopifyRequestContext>();
export const storefrontContext = createContext<StorefrontClient>();
export const readonlySessionContext =
  createContext<ReadonlyCustomerSessionManager>();
export const customerSessionContext = createContext<CustomerSession | null>();

export async function createAppLoadContext(
  _request: Request,
  env: Env,
  executionContext: ExecutionContext,
  provider: RouterContextProvider,
): Promise<RouterContextProvider> {
  const waitUntil = executionContext.waitUntil.bind(executionContext);
  const cache = await caches.open('hydrogen');

  provider.set(envContext, env);
  provider.set(waitUntilContext, waitUntil);
  provider.set(cacheContext, cache);
  return provider;
}
