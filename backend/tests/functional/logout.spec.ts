import {test} from '@japa/runner';
import User from '@/app/models/User.model';
import Browser from '@/tests/helpers/browser';
import LogoutHelper from '@/tests/helpers/logout';
import testUtils from '@adonisjs/core/services/test_utils';

test.group('Logout', (group) => {
  group.each.setup(() => testUtils.db().truncate());
  group.each.setup(async () => {
    await User.create({username: 'alice', password: 'correct horse'});
  });

  test('signs the user out, so me answers 401', async ({assert}) => {
    const browser = await LogoutHelper.openSignedInBrowser();

    const loggedOut = await browser.post('/api/auth/logout');

    assert.deepEqual(loggedOut, {status: 204, body: undefined});
    assert.equal((await browser.get('/api/auth/me')).status, 401);
  });

  test('a session cookie kept after logout answers 401', async ({assert}) => {
    const browser = await LogoutHelper.openSignedInBrowser();
    const keptBeforeLogout = browser.copy();

    await browser.post('/api/auth/logout');

    assert.deepEqual(await keptBeforeLogout.get('/api/auth/me'), {
      status: 401,
      body: {errors: [{message: 'Unauthorized access'}]},
    });
  });

  test('a logout with a {$self} CSRF token answers 403 and keeps the user signed in')
    .with(['missing', 'wrong'] as const)
    .run(async ({assert}, csrfToken) => {
      const browser = await LogoutHelper.openSignedInBrowser();

      browser.csrfToken = csrfToken;

      const response = await browser.post('/api/auth/logout');

      assert.deepEqual(response, {
        status: 403,
        body: {errors: [{message: 'Invalid or expired CSRF token'}]},
      });
      assert.deepEqual(await browser.get('/api/auth/me'), {
        status: 200,
        body: {username: 'alice'},
      });
    });

  test('logout with no signed-in user answers 204', async ({assert}) => {
    const browser = await Browser.open();

    const loggedOut = await browser.post('/api/auth/logout');

    assert.deepEqual(loggedOut, {status: 204, body: undefined});
  });
});
