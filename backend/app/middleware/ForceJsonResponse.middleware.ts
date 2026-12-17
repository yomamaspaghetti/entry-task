import type {HttpContext} from '@adonisjs/http-server';
import type {NextFn} from '@adonisjs/core/types/http';

export default class ForceJsonResponseMiddleware {
  handle(ctx: HttpContext, next: NextFn) {
    ctx.request.request.headers.accept = 'application/json';

    return next();
  }
}
