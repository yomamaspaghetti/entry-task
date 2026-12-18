import {test} from '@japa/runner';
import db from '@adonisjs/lucid/services/db';
import testUtils from '@adonisjs/core/services/test_utils';
import User from '@/app/models/User.model';
import Browser from '@/tests/helpers/browser';
import TodosHelper from '@/tests/helpers/todos';

const UTC_ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const CSRF_REFUSED = {status: 403, body: {errors: [{message: 'Invalid or expired CSRF token'}]}};

test.group('Todos: create', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('answers 201 with the new todo, trimmed, open and without a description', async ({
    assert,
  }) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    const response = await browser.post('/api/todos', {title: '  Buy milk  '});

    assert.equal(response.status, 201);
    const {createdAt, updatedAt, ...todo} = TodosHelper.getTodo(response);

    assert.deepEqual(todo, {key: 'ZEN00001', title: 'Buy milk', description: '', completed: false});
    assert.match(String(createdAt), UTC_ISO_DATE);
    assert.match(String(updatedAt), UTC_ISO_DATE);
  });

  test('stores the new todo under the signed-in user', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await browser.post('/api/todos', {title: '  Buy milk  '});

    const alice = await User.findByOrFail('username', 'alice');
    const storedTodos = await db
      .from('todos')
      .select('user_id', 'key_number', 'title', 'description', 'completed', 'deleted_at');

    assert.deepEqual(storedTodos, [
      {
        user_id: alice.id,
        key_number: '1',
        title: 'Buy milk',
        description: '',
        completed: false,
        deleted_at: null,
      },
    ]);
  });

  test('ignores the fields it does not take, such as completed and key', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    const response = await browser.post('/api/todos', {
      title: 'Buy milk',
      completed: true,
      key: 'ZEN99999',
    });

    assert.equal(response.status, 201);
    assert.include(TodosHelper.getTodo(response), {key: 'ZEN00001', completed: false});
  });

  test('stores a description, trimmed', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    const response = await browser.post('/api/todos', {
      title: 'Buy milk',
      description: '  Two litres\nskimmed  ',
    });

    assert.equal(response.status, 201);
    assert.propertyVal(response.body, 'description', 'Two litres\nskimmed');
  });

  test('stores a description sent empty as the empty string: {$self}')
    .with(['', '   '])
    .run(async ({assert}, description) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      const response = await browser.post('/api/todos', {title: 'Buy milk', description});

      assert.equal(response.status, 201);
      assert.propertyVal(response.body, 'description', '');
    });

  test('gives each user consecutive keys of their own', async ({assert}) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');
    const bob = await TodosHelper.openSignedInBrowser('bob');

    const keys = [
      TodosHelper.getKey(await TodosHelper.create(alice, 'first of alice')),
      TodosHelper.getKey(await TodosHelper.create(alice, 'second of alice')),
      TodosHelper.getKey(await TodosHelper.create(bob, 'first of bob')),
      TodosHelper.getKey(await TodosHelper.create(alice, 'third of alice')),
    ];

    assert.deepEqual(keys, ['ZEN00001', 'ZEN00002', 'ZEN00001', 'ZEN00003']);
  });

  test('ten creates at once get ten consecutive keys, stored in key order', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    const responses = await Promise.all(
      Array.from({length: 10}, (_, index) => TodosHelper.create(browser, `todo ${index}`))
    );

    assert.deepEqual(
      responses.map((response) => response.status),
      Array(10).fill(201)
    );
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'key'), [
      'ZEN00001',
      'ZEN00002',
      'ZEN00003',
      'ZEN00004',
      'ZEN00005',
      'ZEN00006',
      'ZEN00007',
      'ZEN00008',
      'ZEN00009',
      'ZEN00010',
    ]);
  });

  test('keeps every digit of a key number past the padding', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.insertRow({username: 'alice', keyNumber: 99999});

    const created = await TodosHelper.create(browser, 'Buy bread');

    assert.equal(TodosHelper.getKey(created), 'ZEN100000');
    assert.deepEqual(await browser.get('/api/todos/ZEN100000'), {status: 200, body: created.body});
  });

  test('accepts a title and a description at their limits: {scenario}')
    .with([
      {scenario: 'title of 1', title: 'a', description: ''},
      {scenario: 'title of 255', title: 'a'.repeat(255), description: ''},
      {scenario: 'description of 5000', title: 'a', description: 'd'.repeat(5000)},
    ])
    .run(async ({assert}, {title, description}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      const response = await browser.post('/api/todos', {title, description});

      assert.equal(response.status, 201);
      assert.include(TodosHelper.getTodo(response), {title, description});
    });

  test('rejects {scenario} with 422 on its field and creates nothing')
    .with([
      {scenario: 'a missing title', field: 'title', requestBody: {}},
      {scenario: 'a blank title', field: 'title', requestBody: {title: '   '}},
      {scenario: 'a title of 256', field: 'title', requestBody: {title: 'a'.repeat(256)}},
      {
        scenario: 'a description of 5001',
        field: 'description',
        requestBody: {title: 'a', description: 'd'.repeat(5001)},
      },
      {scenario: 'a title that is not a string', field: 'title', requestBody: {title: 5}},
      {
        scenario: 'a description that is not a string',
        field: 'description',
        requestBody: {title: 'a', description: 5},
      },
    ])
    .run(async ({assert}, {field, requestBody}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      const response = await browser.post('/api/todos', requestBody);

      assert.equal(response.status, 422);
      assert.deepEqual(Browser.listErrorFields(response), [field]);
      assert.deepEqual(await TodosHelper.listStoredTitles(), []);
    });

  test('rejects a {field} holding a NUL byte with 422 and creates nothing')
    .with([
      {
        field: 'title',
        requestBody: {title: 'x\u0000y'},
        message: 'The title field must not contain a NUL character',
      },
      {
        field: 'description',
        requestBody: {title: 'a', description: 'x\u0000y'},
        message: 'The description field must not contain a NUL character',
      },
    ])
    .run(async ({assert}, {field, requestBody, message}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      const response = await browser.post('/api/todos', requestBody);

      assert.deepEqual(response, {
        status: 422,
        body: {errors: [{message, field, rule: 'withoutNulCharacter'}]},
      });
      assert.deepEqual(await TodosHelper.listStoredTitles(), []);
    });

  test('without a session answers 401 and creates nothing', async ({assert}) => {
    const browser = await Browser.open();

    const response = await TodosHelper.create(browser, 'Buy milk');

    assert.deepEqual(response, {status: 401, body: {errors: [{message: 'Unauthorized access'}]}});
    assert.deepEqual(await TodosHelper.listStoredTitles(), []);
  });

  test('a create with a {$self} CSRF token answers 403 and creates nothing')
    .with(['missing', 'wrong'] as const)
    .run(async ({assert}, csrfToken) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      browser.csrfToken = csrfToken;

      const response = await TodosHelper.create(browser, 'Buy milk');

      assert.deepEqual(response, CSRF_REFUSED);
      assert.deepEqual(await TodosHelper.listStoredTitles(), []);
    });
});

test.group('Todos: list', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('holds only the signed-in user’s todos', async ({assert}) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');
    const bob = await TodosHelper.openSignedInBrowser('bob');

    await TodosHelper.create(alice, 'of alice');
    await TodosHelper.create(bob, 'of bob');

    assert.deepEqual(await TodosHelper.listTodoFields(alice, 'title'), ['of alice']);
  });

  test('lists each todo with every field it has', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await browser.post('/api/todos', {
      title: 'Buy milk',
      description: 'Two litres',
    });

    assert.deepEqual(await browser.get('/api/todos'), {status: 200, body: [created.body]});
  });

  test('lists the todos oldest first', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'first');
    await TodosHelper.create(browser, 'second');
    await TodosHelper.create(browser, 'third');

    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'key'), [
      'ZEN00001',
      'ZEN00002',
      'ZEN00003',
    ]);
  });

  test('answers an empty list to a user with no todos', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    assert.deepEqual(await browser.get('/api/todos'), {status: 200, body: []});
  });

  test('without a session answers 401', async ({assert}) => {
    const response = await new Browser().get('/api/todos');

    assert.deepEqual(response, {status: 401, body: {errors: [{message: 'Unauthorized access'}]}});
  });
});

const NOT_FOUND = {status: 404, body: {errors: [{message: 'Todo not found'}]}};

test.group('Todos: set completion', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('completed: true answers 200 with the todo completed', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await TodosHelper.create(browser, 'Buy milk');

    const response = await browser.patch('/api/todos/ZEN00001', {completed: true});

    assert.deepEqual(response, {
      status: 200,
      body: {
        ...TodosHelper.getTodo(created),
        completed: true,
        updatedAt: TodosHelper.getTodo(response).updatedAt,
      },
    });
  });

  test('completed: true twice leaves the todo completed', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await TodosHelper.create(browser, 'Buy milk');

    await browser.patch('/api/todos/ZEN00001', {completed: true});

    const secondCompletion = await browser.patch('/api/todos/ZEN00001', {completed: true});

    assert.deepEqual(secondCompletion, {
      status: 200,
      body: {
        ...TodosHelper.getTodo(created),
        completed: true,
        updatedAt: TodosHelper.getTodo(secondCompletion).updatedAt,
      },
    });
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'completed'), [true]);
  });

  test('completed: false reopens a completed todo', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await TodosHelper.create(browser, 'Buy milk');

    await browser.patch('/api/todos/ZEN00001', {completed: true});

    const response = await browser.patch('/api/todos/ZEN00001', {completed: false});

    assert.deepEqual(response, {
      status: 200,
      body: {
        ...TodosHelper.getTodo(created),
        completed: false,
        updatedAt: TodosHelper.getTodo(response).updatedAt,
      },
    });
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'completed'), [false]);
  });

  test('a completed sent as a string answers 422 and changes nothing', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'Buy milk');

    const response = await browser.patch('/api/todos/ZEN00001', {completed: 'true'});

    assert.equal(response.status, 422);
    assert.deepEqual(Browser.listErrorFields(response), ['completed']);
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'completed'), [false]);
  });

  test('a null completed answers 422 and changes nothing', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'Buy milk');
    await browser.patch('/api/todos/ZEN00001', {completed: true});

    const response = await browser.patch('/api/todos/ZEN00001', {completed: null});

    assert.equal(response.status, 422);
    assert.deepEqual(Browser.listErrorFields(response), ['completed']);
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'completed'), [true]);
  });

  test('a key that does not exist answers 404', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    const response = await browser.patch('/api/todos/ZEN00001', {completed: true});

    assert.deepEqual(response, NOT_FOUND);
  });

  test('without a session answers 401', async ({assert}) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(alice, 'of alice');
    const browser = await Browser.open();

    const response = await browser.patch('/api/todos/ZEN00001', {completed: true});

    assert.deepEqual(response, {status: 401, body: {errors: [{message: 'Unauthorized access'}]}});
    assert.deepEqual(await TodosHelper.listTodoFields(alice, 'completed'), [false]);
  });
});

test.group('Todos: delete', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('answers 204 and the todo leaves the list', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'first');
    await TodosHelper.create(browser, 'second');

    const response = await browser.delete('/api/todos/ZEN00001');

    assert.deepEqual(response, {status: 204, body: undefined});
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'key'), ['ZEN00002']);
  });

  test('keeps the deleted todo in the table, marked with when it was deleted', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'Buy milk');

    await browser.delete('/api/todos/ZEN00001');

    const storedTodo = await db.from('todos').where('key_number', 1).firstOrFail();

    assert.instanceOf(storedTodo.deleted_at, Date);
  });

  test('a deleted todo answers 404 to {$self} and stays as it was')
    .with(['GET', 'PATCH', 'DELETE'] as const)
    .run(async ({assert}, method) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      await TodosHelper.create(browser, 'Buy milk');
      await browser.delete('/api/todos/ZEN00001');
      const requestByMethod = {
        GET: () => browser.get('/api/todos/ZEN00001'),
        PATCH: () => browser.patch('/api/todos/ZEN00001', {title: 'Buy bread'}),
        DELETE: () => browser.delete('/api/todos/ZEN00001'),
      };

      const response = await requestByMethod[method]();

      assert.deepEqual(response, NOT_FOUND);
      assert.deepEqual(await TodosHelper.listStoredTitles(), ['Buy milk']);
    });

  test('another user’s key answers 404, as a missing one does, and deletes nothing', async ({
    assert,
  }) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(alice, 'of alice');
    const bob = await TodosHelper.openSignedInBrowser('bob');

    const response = await bob.delete('/api/todos/ZEN00001');

    assert.deepEqual(response, NOT_FOUND);
    assert.deepEqual(await TodosHelper.listTodoFields(alice, 'key'), ['ZEN00001']);
  });

  test('a deleted key is not reused', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'first');
    await TodosHelper.create(browser, 'second');
    await browser.delete('/api/todos/ZEN00002');

    await TodosHelper.create(browser, 'third');

    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'key'), ['ZEN00001', 'ZEN00003']);
  });

  test('without a session answers 401 and deletes nothing', async ({assert}) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(alice, 'of alice');
    const browser = await Browser.open();

    const response = await browser.delete('/api/todos/ZEN00001');

    assert.deepEqual(response, {status: 401, body: {errors: [{message: 'Unauthorized access'}]}});
    assert.deepEqual(await TodosHelper.listTodoFields(alice, 'key'), ['ZEN00001']);
  });

  test('a delete with a {$self} CSRF token answers 403 and deletes nothing')
    .with(['missing', 'wrong'] as const)
    .run(async ({assert}, csrfToken) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      await TodosHelper.create(browser, 'Buy milk');
      browser.csrfToken = csrfToken;

      const response = await browser.delete('/api/todos/ZEN00001');

      assert.deepEqual(response, CSRF_REFUSED);
      assert.deepEqual(await TodosHelper.listTodoFields(browser, 'key'), ['ZEN00001']);
    });
});

test.group('Todos: show', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('answers 200 with the todo', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await browser.post('/api/todos', {
      title: 'Buy milk',
      description: 'Two litres',
    });

    const response = await browser.get('/api/todos/ZEN00001');

    assert.deepEqual(response, {status: 200, body: created.body});
  });

  test('a key that does not exist answers 404', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    assert.deepEqual(await browser.get('/api/todos/ZEN00001'), NOT_FOUND);
  });

  test('another user’s key answers 404, as a missing one does', async ({assert}) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(alice, 'of alice');
    const bob = await TodosHelper.openSignedInBrowser('bob');

    assert.deepEqual(await bob.get('/api/todos/ZEN00001'), NOT_FOUND);
  });

  test('without a session answers 401', async ({assert}) => {
    const alice = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(alice, 'of alice');

    const response = await new Browser().get('/api/todos/ZEN00001');

    assert.deepEqual(response, {status: 401, body: {errors: [{message: 'Unauthorized access'}]}});
  });
});

test.group('Todos: edit', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('sets the title and the description, trimmed', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'Buy milk');

    const response = await browser.patch('/api/todos/ZEN00001', {
      title: '  Buy bread  ',
      description: '  Wholemeal\nsliced  ',
    });

    assert.equal(response.status, 200);
    assert.include(TodosHelper.getTodo(response), {
      key: 'ZEN00001',
      title: 'Buy bread',
      description: 'Wholemeal\nsliced',
      completed: false,
    });
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'title'), ['Buy bread']);
  });

  test('a title alone leaves the description and the completion as they were', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await browser.post('/api/todos', {
      title: 'Buy milk',
      description: 'Two litres',
    });

    await browser.patch('/api/todos/ZEN00001', {completed: true});

    const response = await browser.patch('/api/todos/ZEN00001', {title: 'Buy bread'});

    assert.deepEqual(response, {
      status: 200,
      body: {
        ...TodosHelper.getTodo(created),
        title: 'Buy bread',
        completed: true,
        updatedAt: TodosHelper.getTodo(response).updatedAt,
      },
    });
  });

  test('a description alone leaves the title and the completion as they were', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await browser.post('/api/todos', {
      title: 'Buy milk',
      description: 'Two litres',
    });

    await browser.patch('/api/todos/ZEN00001', {completed: true});

    const response = await browser.patch('/api/todos/ZEN00001', {description: 'Three litres'});

    assert.deepEqual(response, {
      status: 200,
      body: {
        ...TodosHelper.getTodo(created),
        description: 'Three litres',
        completed: true,
        updatedAt: TodosHelper.getTodo(response).updatedAt,
      },
    });
  });

  test('moves updatedAt past createdAt and keeps createdAt', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');

    await TodosHelper.create(browser, 'Buy milk');
    await db
      .from('todos')
      .update({created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z'});

    const response = await browser.patch('/api/todos/ZEN00001', {title: 'Buy bread'});
    const {createdAt, updatedAt} = TodosHelper.getTodo(response);

    assert.equal(createdAt, '2026-01-01T00:00:00.000Z');
    assert.isAbove(Date.parse(String(updatedAt)), Date.parse('2026-01-01T00:00:00.000Z'));
  });

  test('a description sent empty clears it to the empty string: {$self}')
    .with(['', '   '])
    .run(async ({assert}, description) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');
      const created = await browser.post('/api/todos', {
        title: 'Buy milk',
        description: 'Two litres',
      });

      const response = await browser.patch('/api/todos/ZEN00001', {description});

      assert.deepEqual(response, {
        status: 200,
        body: {
          ...TodosHelper.getTodo(created),
          description: '',
          updatedAt: TodosHelper.getTodo(response).updatedAt,
        },
      });
      assert.deepEqual(await TodosHelper.listTodoFields(browser, 'description'), ['']);
    });

  test('an empty PATCH answers 200 with the todo unchanged', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await browser.post('/api/todos', {
      title: 'Buy milk',
      description: 'Two litres',
    });

    const response = await browser.patch('/api/todos/ZEN00001', {});

    assert.deepEqual(response, {status: 200, body: created.body});
  });

  test('drops unknown fields, so the key cannot be changed', async ({assert}) => {
    const browser = await TodosHelper.openSignedInBrowser('alice');
    const created = await TodosHelper.create(browser, 'Buy milk');

    const response = await browser.patch('/api/todos/ZEN00001', {
      key: 'ZEN99999',
      title: 'Buy bread',
    });

    assert.deepEqual(response, {
      status: 200,
      body: {
        ...TodosHelper.getTodo(created),
        title: 'Buy bread',
        updatedAt: TodosHelper.getTodo(response).updatedAt,
      },
    });
    assert.deepEqual(await TodosHelper.listTodoFields(browser, 'key'), ['ZEN00001']);
  });

  test('accepts a title and a description at their limits: {scenario}')
    .with([
      {scenario: 'title of 1', changes: {title: 'a'}},
      {scenario: 'title of 255', changes: {title: 'a'.repeat(255)}},
      {scenario: 'description of 5000', changes: {description: 'd'.repeat(5000)}},
    ])
    .run(async ({assert}, {changes}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');
      const created = await TodosHelper.create(browser, 'Buy milk');

      const response = await browser.patch('/api/todos/ZEN00001', changes);

      assert.deepEqual(response, {
        status: 200,
        body: {
          ...TodosHelper.getTodo(created),
          ...changes,
          updatedAt: TodosHelper.getTodo(response).updatedAt,
        },
      });
    });

  test('rejects {scenario} with 422 on its field and changes nothing')
    .with([
      {scenario: 'an empty title', field: 'title', requestBody: {title: ''}},
      {scenario: 'a blank title', field: 'title', requestBody: {title: '   '}},
      {scenario: 'a null title', field: 'title', requestBody: {title: null}},
      {scenario: 'a title of 256', field: 'title', requestBody: {title: 'a'.repeat(256)}},
      {scenario: 'a title that is not a string', field: 'title', requestBody: {title: 5}},
      {
        scenario: 'a description of 5001',
        field: 'description',
        requestBody: {description: 'd'.repeat(5001)},
      },
      {
        scenario: 'a description that is not a string',
        field: 'description',
        requestBody: {description: 5},
      },
    ])
    .run(async ({assert}, {field, requestBody}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      await TodosHelper.create(browser, 'Buy milk');

      const response = await browser.patch('/api/todos/ZEN00001', requestBody);

      assert.equal(response.status, 422);
      assert.deepEqual(Browser.listErrorFields(response), [field]);
      assert.deepEqual(await TodosHelper.listStoredTitles(), ['Buy milk']);
    });

  test('rejects a {field} holding a NUL byte with 422 and changes nothing')
    .with([
      {
        field: 'title',
        requestBody: {title: 'x\u0000y'},
        message: 'The title field must not contain a NUL character',
      },
      {
        field: 'description',
        requestBody: {description: 'x\u0000y'},
        message: 'The description field must not contain a NUL character',
      },
    ])
    .run(async ({assert}, {field, requestBody, message}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      await TodosHelper.create(browser, 'Buy milk');

      const response = await browser.patch('/api/todos/ZEN00001', requestBody);

      assert.deepEqual(response, {
        status: 422,
        body: {errors: [{message, field, rule: 'withoutNulCharacter'}]},
      });
      assert.deepEqual(await TodosHelper.listStoredTitles(), ['Buy milk']);
    });

  test('another user’s key answers 404 to a {field} change and changes nothing')
    .with([
      {field: 'completed', changes: {completed: true}},
      {field: 'title', changes: {title: 'of bob'}},
    ])
    .run(async ({assert}, {changes}) => {
      const alice = await TodosHelper.openSignedInBrowser('alice');
      const created = await TodosHelper.create(alice, 'of alice');
      const bob = await TodosHelper.openSignedInBrowser('bob');

      const response = await bob.patch('/api/todos/ZEN00001', changes);

      assert.deepEqual(response, NOT_FOUND);
      assert.deepEqual(await alice.get('/api/todos/ZEN00001'), {status: 200, body: created.body});
    });

  test('an edit with a {$self} CSRF token answers 403 and changes nothing')
    .with(['missing', 'wrong'] as const)
    .run(async ({assert}, csrfToken) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');
      const created = await TodosHelper.create(browser, 'Buy milk');

      browser.csrfToken = csrfToken;

      const response = await browser.patch('/api/todos/ZEN00001', {
        title: 'Buy bread',
        completed: true,
      });

      assert.deepEqual(response, CSRF_REFUSED);
      assert.deepEqual(await browser.get('/api/todos/ZEN00001'), {
        status: 200,
        body: created.body,
      });
    });
});

test.group('Todos: a key that is not a todo key', (group) => {
  group.each.setup(() => testUtils.db().truncate());

  test('{method} {key} answers 404')
    .with([
      {method: 'GET', key: 'ZEN00001%00'},
      {method: 'PATCH', key: 'ZEN00001%00'},
      {method: 'DELETE', key: 'ZEN00001%00'},
      {method: 'GET', key: 'zen00001'},
      {method: 'GET', key: 'ZEN'},
      {method: 'GET', key: 'ZEN9007199254740991'},
      {method: 'PATCH', key: 'ZEN9007199254740991'},
      {method: 'DELETE', key: 'ZEN9007199254740991'},
      {method: 'GET', key: 'ZEN99999999999999999999'},
      {method: 'PATCH', key: 'ZEN99999999999999999999'},
      {method: 'DELETE', key: 'ZEN99999999999999999999'},
      {method: 'GET', key: 'XYZ00001'},
      {method: 'PATCH', key: 'XYZ00001'},
      {method: 'DELETE', key: 'XYZ00001'},
      {method: 'GET', key: 'ZEN1'},
      {method: 'PATCH', key: 'ZEN1'},
      {method: 'DELETE', key: 'ZEN1'},
      {method: 'GET', key: 'ZEN000001'},
      {method: 'PATCH', key: 'ZEN000001'},
      {method: 'DELETE', key: 'ZEN000001'},
      {method: 'GET', key: 'ZEN-0001'},
      {method: 'PATCH', key: 'ZEN-0001'},
      {method: 'DELETE', key: 'ZEN-0001'},
    ] as const)
    .run(async ({assert}, {method, key}) => {
      const browser = await TodosHelper.openSignedInBrowser('alice');

      await TodosHelper.create(browser, 'Buy milk');
      const path = `/api/todos/${key}`;
      const requestByMethod = {
        GET: () => browser.get(path),
        PATCH: () => browser.patch(path, {title: 'changed'}),
        DELETE: () => browser.delete(path),
      };

      const response = await requestByMethod[method]();

      assert.deepEqual(response, NOT_FOUND);
      assert.deepEqual(await TodosHelper.listTodoFields(browser, 'title'), ['Buy milk']);
    });
});
