import {defineConfig} from '@adonisjs/shield';
import {secureCookies} from '@/config/app';

const shieldConfig = defineConfig({
  csp: {
    enabled: false,
    directives: {},
    reportOnly: false,
  },

  csrf: {
    enabled: true,
    exceptRoutes: [],
    enableXsrfCookie: true,
    methods: ['POST', 'PUT', 'PATCH', 'DELETE'],

    // Shield forces httpOnly off here: frontend/src/api/client.ts copies it into X-XSRF-TOKEN.
    cookieOptions: {
      sameSite: 'lax',
      secure: secureCookies,
    },
  },

  xFrame: {
    enabled: true,
    action: 'DENY',
  },

  hsts: {
    enabled: true,
    maxAge: '180 days',
  },

  contentTypeSniffing: {
    enabled: true,
  },
});

export default shieldConfig;
