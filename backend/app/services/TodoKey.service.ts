import config from '@adonisjs/core/services/config';

export default class TodoKeyService {
  /** A number wider than the digit count keeps all its digits, so keys stay unique past the padding. */
  format(keyNumber: number): string {
    const digits = String(keyNumber).padStart(config.get<number>('todos.keyDigitCount'), '0');

    return `${this.getPrefix()}${digits}`;
  }

  /** Null unless the text is exactly what `format` makes for a positive safe integer. */
  parseKey(key: string): number | null {
    const keyNumber = Number(key.slice(this.getPrefix().length));

    if (!Number.isSafeInteger(keyNumber) || keyNumber < 1) {
      return null;
    }

    return this.format(keyNumber) === key ? keyNumber : null;
  }

  private getPrefix() {
    return config.get<string>('todos.keyPrefix');
  }
}
