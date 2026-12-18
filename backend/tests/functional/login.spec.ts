import {test} from '@japa/runner';
import User from '@/app/models/User.model';
import Browser from '@/tests/helpers/browser';
import testUtils from '@adonisjs/core/services/test_utils';

test.group('Login', (group) => {
  group.each.setup(() => testUtils.db().truncate());
  group.each.setup(async () => {
    await User.create({username: 'Alice', password: 'correct horse'});
  });

  test('signs the user in, so me returns them', async ({assert}) => {
    const browser = await Browser.open();

    const loggedIn = await browser.post('/api/auth/login', {
      username: '  aLICE ',
      password: 'correct horse',
    });

    assert.deepEqual(loggedIn, {status: 200, body: {username: 'Alice'}});
    assert.deepEqual(await browser.get('/api/auth/me'), {
      status: 200,
      body: {username: 'Alice'},
    });
  });

  test('a wrong password and an unknown user get the same 400', async ({assert}) => {
    const browser = await Browser.open();
    const invalidCredentialsAnswer = {
      status: 400,
      body: {errors: [{message: 'Invalid username or password'}]},
    };

    const wrongPassword = await browser.post('/api/auth/login', {
      username: 'alice',
      password: 'wrong horse',
    });
    const unknownUser = await browser.post('/api/auth/login', {
      username: 'bob',
      password: 'correct horse',
    });

    assert.deepEqual(wrongPassword, invalidCredentialsAnswer);
    assert.deepEqual(unknownUser, invalidCredentialsAnswer);
    assert.equal((await browser.get('/api/auth/me')).status, 401);
  });

  test('a username holding a NUL byte gets the same 400 as a wrong password', async ({assert}) => {
    const browser = await Browser.open();

    const response = await browser.post('/api/auth/login', {
      username: 'ali\u0000ce',
      password: 'correct horse',
    });

    assert.deepEqual(response, {
      status: 400,
      body: {errors: [{message: 'Invalid username or password'}]},
    });
    assert.equal((await browser.get('/api/auth/me')).status, 401);
  });

  test('a login with {scenario} answers 422 on its field and signs nobody in')
    .with([
      {scenario: 'a missing username', field: 'username', requestBody: {password: 'correct horse'}},
      {scenario: 'a missing password', field: 'password', requestBody: {username: 'alice'}},
      {
        scenario: 'a username that is not a string',
        field: 'username',
        requestBody: {username: 12345, password: 'correct horse'},
      },
      {
        scenario: 'a password that is not a string',
        field: 'password',
        requestBody: {username: 'alice', password: 12345678},
      },
    ])
    .run(async ({assert}, {field, requestBody}) => {
      const browser = await Browser.open();

      const response = await browser.post('/api/auth/login', requestBody);

      assert.equal(response.status, 422);
      assert.deepEqual(Browser.listErrorFields(response), [field]);
      assert.equal((await browser.get('/api/auth/me')).status, 401);
    });

  test('a login with a {$self} CSRF token answers 403 and signs nobody in')
    .with(['missing', 'wrong'] as const)
    .run(async ({assert}, csrfToken) => {
      const browser = await Browser.open();

      browser.csrfToken = csrfToken;

      const response = await browser.post('/api/auth/login', {
        username: 'alice',
        password: 'correct horse',
      });

      assert.deepEqual(response, {
        status: 403,
        body: {errors: [{message: 'Invalid or expired CSRF token'}]},
      });
      assert.equal((await browser.get('/api/auth/me')).status, 401);
    });

  test('a cookie kept from before the login does not sign in', async ({assert}) => {
    const browser = await Browser.open();
    const keptBeforeLogin = browser.copy();

    await browser.post('/api/auth/login', {username: 'alice', password: 'correct horse'});

    assert.equal((await keptBeforeLogin.get('/api/auth/me')).status, 401);
  });

  test('sets a 7-day HttpOnly SameSite=Lax session cookie and a 7-day XSRF-TOKEN', async ({
    assert,
  }) => {
    const browser = await Browser.open();

    await browser.post('/api/auth/login', {username: 'alice', password: 'correct horse'});

    const listCookieAttributes = (cookieName: string) =>
      browser.lastSetCookieHeaders
        .find((header) => header.startsWith(`${cookieName}=`))
        ?.split('; ')
        .slice(1) ?? [];

    assert.includeMembers(listCookieAttributes('zentask-session'), [
      'Max-Age=604800',
      'HttpOnly',
      'SameSite=Lax',
    ]);
    assert.include(listCookieAttributes('XSRF-TOKEN'), 'Max-Age=604800');
  });
});
