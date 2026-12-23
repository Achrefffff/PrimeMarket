import {index, route, type RouteConfig} from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('robots.txt', 'routes/robots.tsx'),
  route('*', 'routes/catchall.tsx'),
] satisfies RouteConfig;
