import {test} from '@japa/runner';
import Browser from '@/tests/helpers/browser';
import OpenApiHelper from '@/tests/helpers/openapi';

test.group('OpenAPI schema', () => {
  test('describes every route the app registers', async ({assert}) => {
    const described = OpenApiHelper.listOperations(await OpenApiHelper.readSchema());

    const registered = OpenApiHelper.listRegisteredRoutes().map(
      ({method, path}) => `${method} ${path}`
    );

    assert.isAbove(registered.length, 0);
    assert.includeMembers(described, registered);
  });

  test('answers a body it cannot read with a listed status and one error', async ({assert}) => {
    const schema = await OpenApiHelper.readSchema();
    const browser = await Browser.open();
    // The body parser reads a body only for these methods, so only they can fail on one.
    const routes = OpenApiHelper.listRegisteredRoutes().filter(({method}) =>
      ['POST', 'PATCH', 'DELETE'].includes(method)
    );
    // The second body is over the body parser's 1 MB JSON limit.
    const unreadableBodies = ['{"title":', JSON.stringify({title: 'x'.repeat(2_000_000)})];
    const answered: string[] = [];
    const unlisted: string[] = [];

    for (const {method, path} of routes) {
      const url = path.replace('{key}', 'ZEN00001');

      for (const unreadableBody of unreadableBodies) {
        const response = await browser.sendText(method, url, unreadableBody);
        const methodPathStatus = `${method} ${path} ${response.status}`;
        // V8 words the 400 message and Node versions change it; the app decides only the shape.
        const errorShape = JSON.stringify(response.body, (property, value) =>
          property === 'message' && typeof value === 'string' ? 'text' : value
        );

        answered.push(`${methodPathStatus} ${errorShape}`);

        if (!OpenApiHelper.listStatuses(schema, method, path).includes(response.status)) {
          unlisted.push(methodPathStatus);
        }
      }
    }

    assert.deepEqual(
      answered,
      routes.flatMap(({method, path}) =>
        [400, 413].map((status) => `${method} ${path} ${status} {"errors":[{"message":"text"}]}`)
      )
    );
    assert.deepEqual(unlisted, []);
  });
});
