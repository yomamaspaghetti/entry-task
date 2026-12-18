import {readFile} from 'node:fs/promises';
import {parse} from 'yaml';
import router from '@adonisjs/core/services/router';
import Browser from '@/tests/helpers/browser';

export default class OpenApiHelper {
  static async readSchema(): Promise<unknown> {
    return parse(await readFile(new URL('../../openapi.yaml', import.meta.url), 'utf8'));
  }

  static listOperations(document: unknown) {
    return Object.entries(OpenApiHelper.getPaths(document)).flatMap(([path, pathItem]) =>
      Object.keys(pathItem ?? {})
        .filter((method) => ['get', 'post', 'patch', 'put', 'delete'].includes(method))
        .map((method) => `${method.toUpperCase()} ${path}`)
    );
  }

  static listStatuses(document: unknown, method: string, path: string) {
    const pathItem = OpenApiHelper.getPaths(document)[path];
    const operation = Browser.isRecord(pathItem) ? pathItem[method.toLowerCase()] : undefined;
    const responses = Browser.isRecord(operation) ? operation.responses : undefined;

    return Browser.isRecord(responses) ? Object.keys(responses).map(Number) : [];
  }

  static getPaths(document: unknown) {
    if (!Browser.isRecord(document) || !Browser.isRecord(document.paths)) {
      return {};
    }

    return document.paths;
  }

  /** Each route the app registers, with its path written as the schema writes it. */
  static listRegisteredRoutes() {
    return Object.values(router.toJSON())
      .flat()
      .flatMap((route) =>
        route.methods
          .filter((method) => method !== 'HEAD')
          .map((method) => ({method, path: route.pattern.replace(/:(\w+)/g, '{$1}')}))
      );
  }
}
