import {test} from '@japa/runner';
import config from '@adonisjs/core/services/config';
import TodoKeyService from '@/app/services/TodoKey.service';

test.group('TodoKeyService.format', () => {
  test('pads the number to the digit count: {expected}')
    .with([
      {keyNumber: 1, expected: 'ZEN00001'},
      {keyNumber: 99999, expected: 'ZEN99999'},
      {keyNumber: 100000, expected: 'ZEN100000'},
    ])
    .run(({assert}, {keyNumber, expected}) => {
      assert.equal(new TodoKeyService().format(keyNumber), expected);
    });
});

test.group('TodoKeyService.parseKey', () => {
  test('reads {key} as {expected}')
    .with([
      {key: 'ZEN00001', expected: 1},
      {key: 'ZEN99999', expected: 99999},
      {key: 'ZEN100000', expected: 100000},
      {key: 'ZEN9007199254740991', expected: 9007199254740991},
    ])
    .run(({assert}, {key, expected}) => {
      assert.equal(new TodoKeyService().parseKey(key), expected);
    });

  test('says {$self} is not a key')
    .with([
      'ZEN1',
      'ZEN000001',
      'zen00001',
      'XYZ00001',
      'ZEN00000',
      'ZEN-0001',
      'ZEN',
      '00001',
      'ZEN0000A',
      'ZEN00001\u0000',
      'ZEN9007199254740992',
      'ZEN99999999999999999999',
    ])
    .run(({assert}, key) => {
      assert.isNull(new TodoKeyService().parseKey(key));
    });
});

test.group('TodoKeyService under another prefix and digit count', (group) => {
  group.each.setup(() => {
    const todosConfig = config.get('todos');

    config.set('todos', {keyPrefix: 'TSK', keyDigitCount: 3});

    return () => config.set('todos', todosConfig);
  });

  test('formats 7 as TSK007', ({assert}) => {
    assert.equal(new TodoKeyService().format(7), 'TSK007');
  });

  test('reads TSK007 as 7', ({assert}) => {
    assert.equal(new TodoKeyService().parseKey('TSK007'), 7);
  });

  test('says ZEN00007 is not a key', ({assert}) => {
    assert.isNull(new TodoKeyService().parseKey('ZEN00007'));
  });
});
