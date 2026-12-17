import {defineConfig} from '@adonisjs/auth';
import {sessionGuard, sessionUserProvider} from '@adonisjs/auth/session';
import type {InferAuthenticators} from '@adonisjs/auth/types';

const authConfig = defineConfig({
  default: 'web',

  guards: {
    web: sessionGuard({
      useRememberMeTokens: false,

      provider: sessionUserProvider({
        model: () => import('@/app/models/User.model'),
      }),
    }),
  },
});

export default authConfig;

type Guards = InferAuthenticators<typeof authConfig>;

/** Types `ctx.auth`; Adonis needs a string-keyed record, and lint bans the empty interface. */
declare module '@adonisjs/auth/types' {
  export interface Authenticators extends Guards {
    [guard: string]: Guards[keyof Guards];
  }
}
