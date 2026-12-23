import {index, route, type RouteConfig} from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('collections', 'routes/collections._index.tsx'),
  route('collections/:handle', 'routes/collections.$handle.tsx'),
  route('products/:handle', 'routes/products.$handle.tsx'),
  route('cart', 'routes/cart.tsx'),
  route('search', 'routes/search.tsx'),
  route('account', 'routes/account.tsx'),
  route('policies', 'routes/policies._index.tsx'),
  route('policies/:handle', 'routes/policies.$handle.tsx'),
  route('sitemap.xml', 'routes/sitemap.tsx'),
  route('robots.txt', 'routes/robots.tsx'),
  route('*', 'routes/catchall.tsx'),
] satisfies RouteConfig;
