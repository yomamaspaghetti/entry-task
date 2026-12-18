import {test} from '@japa/runner';
import hash from '@adonisjs/core/services/hash';
import User from '@/app/models/User.model';
import Browser from '@/tests/helpers/browser';
import RegisterHelper from '@/tests/helpers/register';
import testUtils from '@adonisjs/core/services/test_utils';

test.group('Register', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('signs the new user in, so me returns them', async ({assert}) => {
    const browser = await Browser.open();

    const registered = await browser.post('/api/auth/register', {
      username: '  Alice ',
      password: 'correct horse',
    });

    assert.deepEqual(registered, {status: 201, body: {username: 'Alice'}});
    assert.deepEqual(await browser.get('/api/auth/me'), {
      status: 200,
      body: {username: 'Alice'},
    });
  });

  test('stores the password hashed, not as sent', async ({assert}) => {
    const browser = await Browser.open();

    await browser.post('/api/auth/register', {username: 'alice', password: 'correct horse'});

    const {password} = await User.findByOrFail('username', 'alice');

    assert.notEqual(password, 'correct horse');
    assert.isTrue(await hash.verify(password, 'correct horse'));
  });

  test('the new account can log in from another browser', async ({assert}) => {
    const registering = await Browser.open();

    await registering.post('/api/auth/register', {username: 'alice', password: 'correct horse'});
    const browser = await Browser.open();

    const loggedIn = await browser.post('/api/auth/login', {
      username: 'alice',
      password: 'correct horse',
    });

    assert.deepEqual(loggedIn, {status: 200, body: {username: 'alice'}});
  });

  test('keeps the spaces around the password, so a login {scenario}')
    .with([
      {
        scenario: 'with them answers 200',
        loginPassword: '  correct horse  ',
        expected: {status: 200, body: {username: 'alice'}},
      },
      {
        scenario: 'without them answers 400',
        loginPassword: 'correct horse',
        expected: {status: 400, body: {errors: [{message: 'Invalid username or password'}]}},
      },
    ])
    .run(async ({assert}, {loginPassword, expected}) => {
      const registering = await Browser.open();

      await registering.post('/api/auth/register', {
        username: 'alice',
        password: '  correct horse  ',
      });
      const browser = await Browser.open();

      const loggedIn = await browser.post('/api/auth/login', {
        username: 'alice',
        password: loginPassword,
      });

      assert.deepEqual(loggedIn, expected);
    });

  test('a username taken in another letter case answers 422 on the username field', async ({
    assert,
  }) => {
    await User.create({username: 'Alice', password: 'correct horse'});
    const browser = await Browser.open();

    const response = await browser.post('/api/auth/register', {
      username: 'ALICE',
      password: 'another password',
    });

    assert.deepEqual(response, {
      status: 422,
      body: {
        errors: [
          {
            message: 'The username has already been taken',
            field: 'username',
            rule: 'database.unique',
          },
        ],
      },
    });
    assert.deepEqual(await RegisterHelper.listRegisteredUsernames(), ['Alice']);
  });

  test('registers racing for one username in several letter cases create one user', async ({
    assert,
  }) => {
    const usernames = ['alice', 'Alice', 'ALICE', 'aLICE', 'alicE'];
    const browsers = await Promise.all(usernames.map(() => Browser.open()));

    const responses = await Promise.all(
      browsers.map((browser, index) =>
        browser.post('/api/auth/register', {
          username: usernames[index],
          password: 'correct horse',
        })
      )
    );

    assert.deepEqual(
      responses.map((response) => response.status).sort(),
      [201, 422, 422, 422, 422]
    );

    const registered = await RegisterHelper.listRegisteredUsernames();

    assert.deepEqual(
      registered.map((username) => username.toLowerCase()),
      ['alice']
    );
  });

  test('a register with a {$self} CSRF token answers 403 JSON and creates no user')
    .with(['missing', 'wrong'] as const)
    .run(async ({assert}, csrfToken) => {
      const browser = await Browser.open();

      browser.csrfToken = csrfToken;

      const response = await browser.post('/api/auth/register', {
        username: 'alice',
        password: 'correct horse',
      });

      assert.deepEqual(response, {
        status: 403,
        body: {errors: [{message: 'Invalid or expired CSRF token'}]},
      });
      assert.deepEqual(await RegisterHelper.listRegisteredUsernames(), []);
    });

  test('accepts a username and a password at their limits: {username}')
    .with([
      {username: 'abc', password: '12345678'},
      {username: 'a'.repeat(32), password: 'p'.repeat(128)},
      {username: 'a.b_c-d9', password: '12345678'},
    ])
    .run(async ({assert}, credentials) => {
      const browser = await Browser.open();

      const response = await browser.post('/api/auth/register', credentials);

      assert.deepEqual(response, {status: 201, body: {username: credentials.username}});
    });

  test('rejects {scenario} with 422 on its field and creates no user')
    .with([
      {
        scenario: 'a username of 2',
        field: 'username',
        requestBody: {username: 'ab', password: '12345678'},
      },
      {
        scenario: 'a username of 33',
        field: 'username',
        requestBody: {username: 'a'.repeat(33), password: '12345678'},
      },
      {
        scenario: 'a username holding a space',
        field: 'username',
        requestBody: {username: 'al ice', password: '12345678'},
      },
      {
        scenario: 'a password of 7',
        field: 'password',
        requestBody: {username: 'alice', password: '1234567'},
      },
      {
        scenario: 'a password of 129',
        field: 'password',
        requestBody: {username: 'alice', password: 'p'.repeat(129)},
      },
      {scenario: 'a missing username', field: 'username', requestBody: {password: '12345678'}},
      {scenario: 'a missing password', field: 'password', requestBody: {username: 'alice'}},
      {
        scenario: 'a username that is not a string',
        field: 'username',
        requestBody: {username: 12345, password: '12345678'},
      },
      {
        scenario: 'a password that is not a string',
        field: 'password',
        requestBody: {username: 'alice', password: 12345678},
      },
    ])
    .run(async ({assert}, {field, requestBody}) => {
      const browser = await Browser.open();

      const response = await browser.post('/api/auth/register', requestBody);

      assert.equal(response.status, 422);
      assert.deepEqual(Browser.listErrorFields(response), [field]);
      assert.deepEqual(await RegisterHelper.listRegisteredUsernames(), []);
    });
});
