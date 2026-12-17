process.env.NODE_ENV = 'test';

import {register} from 'node:module';
import 'reflect-metadata';
import {Ignitor, prettyPrintError} from '@adonisjs/core/ignitor';
import {configure, processCLIArgs, run} from '@japa/runner';

register('./alias_hook.js', import.meta.url);

const APP_ROOT = new URL('../', import.meta.url);

const importModule = (filePath: string) => {
  if (filePath.startsWith('./') || filePath.startsWith('../')) {
    return import(new URL(filePath, APP_ROOT).href);
  }

  return import(filePath);
};

new Ignitor(APP_ROOT, {importer: importModule})
  .tap((app) => {
    app.booting(async () => {
      await import('@/start/env');
    });
    app.listen('SIGTERM', () => app.terminate());
    app.listenIf(app.managedByPm2, 'SIGINT', () => app.terminate());
  })
  .testRunner()
  .configure(async (app) => {
    const {runnerHooks, ...japaConfig} = await import('@/tests/bootstrap');

    processCLIArgs(process.argv.splice(2));
    configure({
      ...app.rcFile.tests,
      ...japaConfig,
      ...{
        setup: runnerHooks.setup,
        teardown: runnerHooks.teardown.concat([() => app.terminate()]),
      },
    });
  })
  .run(() => run())
  .catch((error) => {
    process.exitCode = 1;
    prettyPrintError(error);
  });
