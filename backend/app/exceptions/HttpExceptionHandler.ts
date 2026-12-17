import {errors as vineErrors} from '@vinejs/vine';
import {errors as authErrors} from '@adonisjs/auth';
import {ExceptionHandler} from '@adonisjs/core/http';
import type {HttpContext} from '@adonisjs/http-server';

type ErrorEntry = {message: string; field?: string; rule?: string};

/** Every error answers `{errors: [...]}` here, not by its own `handle`, which may redirect. */
export default class HttpExceptionHandler extends ExceptionHandler {
  async handle(error: unknown, ctx: HttpContext) {
    const {status, errors} = this.toErrorResponse(error);

    return ctx.response.status(status).send({errors});
  }

  async report(error: unknown, ctx: HttpContext) {
    if (this.isTakenUsername(error)) {
      return;
    }

    return super.report(error, ctx);
  }

  private toErrorResponse(error: unknown): {status: number; errors: ErrorEntry[]} {
    if (error instanceof vineErrors.E_VALIDATION_ERROR) {
      const entries: ErrorEntry[] = error.messages;

      return {
        status: 422,
        errors: entries.map(({message, field, rule}) => ({message, field, rule})),
      };
    }

    if (this.isTakenUsername(error)) {
      // Two registers that race both pass the validator's lookup; the unique index rejects the second.
      return {
        status: 422,
        errors: [
          {
            message: 'The username has already been taken',
            field: 'username',
            rule: 'database.unique',
          },
        ],
      };
    }

    if (error instanceof authErrors.E_INVALID_CREDENTIALS) {
      return {status: 400, errors: [{message: 'Invalid username or password'}]};
    }

    if (this.isClientError(error)) {
      return {status: error.status, errors: [{message: error.message}]};
    }

    return {status: 500, errors: [{message: 'Something went wrong'}]};
  }

  /** Adonis's `Exception`s, and a bad JSON body's `SyntaxError`, which only gets `status` added. */
  private isClientError(error: unknown): error is Error & {status: number} {
    return (
      error instanceof Error &&
      'status' in error &&
      typeof error.status === 'number' &&
      error.status >= 400 &&
      error.status < 500
    );
  }

  private isTakenUsername(error: unknown) {
    return (
      error instanceof Error &&
      'code' in error &&
      // Postgres's unique_violation
      error.code === '23505' &&
      'constraint' in error &&
      error.constraint === 'users_username_unique'
    );
  }
}
