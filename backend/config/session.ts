import {secureCookies} from '@/config/app';
import {defineConfig, stores} from '@adonisjs/session';

const sessionConfig = defineConfig({
  enabled: true,
  cookieName: 'zentask-session',
  clearWithBrowser: false,

  // Idle lifetime: every request renews it, so a login ends after 7 days without one.
  age: '7d',

  cookie: {
    path: '/',
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'lax',
  },

  store: 'database',

  stores: {
    database: stores.database(),
  },
});

export default sessionConfig;
