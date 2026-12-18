import env from '@/start/env';

type BrowserResponse = {status: number; body: unknown};

/** Keeps cookies and sends X-XSRF-TOKEN as the frontend does; Japa's client resets the session. */
export default class Browser {
  #cookies = new Map<string, string>();
  lastSetCookieHeaders: string[] = [];
  /** `missing` and `wrong` send a mutation the way a forged cross-site request would. */
  csrfToken: 'fromCookie' | 'missing' | 'wrong' = 'fromCookie';

  async get(path: string) {
    return this.#request('GET', path);
  }

  async post(path: string, body?: object) {
    return this.#request('POST', path, body);
  }

  /** Sends `rawBody` as the JSON body as it is, so a test can send a body that does not parse. */
  async sendText(method: string, path: string, rawBody: string) {
    return this.#request(method, path, rawBody);
  }

  async patch(path: string, body?: object) {
    return this.#request('PATCH', path, body);
  }

  async delete(path: string) {
    return this.#request('DELETE', path);
  }

  /** A second browser holding the cookies this one holds now, as a stolen or kept copy would. */
  copy() {
    const copy = new Browser();

    copy.#cookies = new Map(this.#cookies);

    return copy;
  }

  async #request(method: string, path: string, body?: object | string): Promise<BrowserResponse> {
    const headers = new Headers({'content-type': 'application/json'});

    headers.set('cookie', [...this.#cookies].map(([name, value]) => `${name}=${value}`).join('; '));
    const xsrfToken = {
      fromCookie: this.#cookies.get('XSRF-TOKEN'),
      missing: undefined,
      wrong: 'not-the-xsrf-token',
    }[this.csrfToken];

    if (method !== 'GET' && xsrfToken) {
      headers.set('x-xsrf-token', xsrfToken);
    }

    const url = new URL(path, `http://${env.get('HOST')}:${env.get('PORT')}`);
    const payload = typeof body === 'string' ? body : JSON.stringify(body);
    const response = await fetch(url, {method, headers, body: payload});

    this.lastSetCookieHeaders = response.headers.getSetCookie();
    this.#keepCookies(this.lastSetCookieHeaders);

    const responseText = await response.text();

    return {status: response.status, body: responseText ? JSON.parse(responseText) : undefined};
  }

  #keepCookies(setCookieHeaders: string[]) {
    for (const header of setCookieHeaders) {
      const [nameAndValue] = header.split(';');
      const separatorIndex = nameAndValue.indexOf('=');
      const name = nameAndValue.slice(0, separatorIndex);
      const value = nameAndValue.slice(separatorIndex + 1);

      if (value) {
        this.#cookies.set(name, value);
      } else {
        this.#cookies.delete(name);
      }
    }
  }

  /** Loads `GET /api/auth/me` as the frontend does, to hold the XSRF-TOKEN a mutation needs. */
  static async open() {
    const browser = new Browser();

    await browser.get('/api/auth/me');

    return browser;
  }

  static isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }

  static listErrorFields(response: {body: unknown}) {
    const errors = Browser.isRecord(response.body) ? response.body.errors : undefined;

    if (!Array.isArray(errors)) {
      throw new Error(`Expected errors, got ${JSON.stringify(response.body)}`);
    }

    return errors.map((error: unknown) => (Browser.isRecord(error) ? error.field : undefined));
  }
}
