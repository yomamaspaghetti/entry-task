import {test} from '@japa/runner';
import {Exception} from '@adonisjs/core/exceptions';
import testUtils from '@adonisjs/core/services/test_utils';
import HttpExceptionHandler from '@/app/exceptions/HttpExceptionHandler';

test.group('HttpExceptionHandler', () => {
  test('an error with status 500 answers the generic message, not its own', async ({assert}) => {
    const ctx = await testUtils.createHttpContext();

    await new HttpExceptionHandler().handle(
      new Exception('Connection to db:5432 refused', {status: 500}),
      ctx
    );

    assert.equal(ctx.response.getStatus(), 500);
    assert.deepEqual(ctx.response.getBody(), {errors: [{message: 'Something went wrong'}]});
  });
});
