import {assert} from '@japa/assert';
import type {Config} from '@japa/runner/types';
import testUtils from '@adonisjs/core/services/test_utils';

export const plugins: Config['plugins'] = [assert()];

export const runnerHooks: Required<Pick<Config, 'setup' | 'teardown'>> = {
  setup: [() => testUtils.db().migrate()],
  teardown: [],
};

export const configureSuite: Config['configureSuite'] = (suite) => {
  if (suite.name === 'functional') {
    return suite.setup(() => testUtils.httpServer().start());
  }
};
