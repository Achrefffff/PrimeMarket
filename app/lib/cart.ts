import {createCartComponents} from '@shopify/hydrogen/react';
import type {PrimeCartHandlers} from './cart-handlers';

export const {
  CartProvider,
  useCart,
  useSuspenseCart,
  useCartActions,
  useCartForm,
} = createCartComponents<PrimeCartHandlers>();
