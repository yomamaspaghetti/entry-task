import env from '@/start/env';
import {defineConfig} from '@adonisjs/core/http';

/** Off only over plain HTTP (local Docker, tests), where a browser may drop a Secure cookie. */
export const secureCookies = env.get('COOKIE_SECURE', true);

export const http = defineConfig({
  generateRequestId: true,
  allowMethodSpoofing: false,
  useAsyncLocalStorage: false,

  router: {
    matcher: 'tree',
  },

  redirect: {
    forwardQueryString: true,
  },

  /** Only the XSRF-TOKEN takes `maxAge` here; the session lifetime is `age` in session.ts. */
  cookie: {
    domain: '',
    path: '/',
    maxAge: '7d',
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'lax',
  },
});
