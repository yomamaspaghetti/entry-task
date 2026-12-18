import {test} from '@japa/runner';
import User from '@/app/models/User.model';
import Browser from '@/tests/helpers/browser';
import testUtils from '@adonisjs/core/services/test_utils';

test.group('Me', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('answers the signed-in user', async ({assert}) => {
    await User.create({username: 'alice', password: 'correct horse'});
    const browser = await Browser.open();

    await browser.post('/api/auth/login', {username: 'alice', password: 'correct horse'});

    assert.deepEqual(await browser.get('/api/auth/me'), {
      status: 200,
      body: {username: 'alice'},
    });
  });

  test('without a session answers 401', async ({assert}) => {
    const response = await new Browser().get('/api/auth/me');

    assert.deepEqual(response, {status: 401, body: {errors: [{message: 'Unauthorized access'}]}});
  });
});
