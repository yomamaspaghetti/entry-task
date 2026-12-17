import type {ErrorsErrorsItem as ErrorEntry} from '@/api/generated/zentask.schemas';

/** A request the server answered with a status outside 2xx. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors: ErrorEntry[];

  constructor(method: string, url: string, status: number, errors: ErrorEntry[]) {
    const detail = errors.map((entry) => entry.message).join('; ');

    super(`${method} ${url} answered ${status}${detail ? `: ${detail}` : ''}`);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  findFieldMessage(field: string): string | undefined {
    return this.errors.find((entry) => entry.field === field)?.message;
  }
}

const unauthorizedListeners = new Set<() => void>();

/** Calls `listener` after any request is answered 401. Returns the function that unsubscribes it. */
export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);

  return () => unauthorizedListeners.delete(listener);
}

/** Shield checks the cookie's raw value, still URL-encoded, so it is not decoded here. */
function getXsrfToken(): string {
  const prefix = 'XSRF-TOKEN=';
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(prefix));

  return cookie?.slice(prefix.length) ?? '';
}

function send(url: string, options: RequestInit): Promise<Response> {
  const headers = new Headers(options.headers);
  const method = options.method ?? 'GET';

  headers.set('Accept', 'application/json');

  if (method !== 'GET') {
    headers.set('X-XSRF-TOKEN', getXsrfToken());
  }

  return fetch(url, {...options, headers, credentials: 'same-origin'});
}

function isErrorEntry(entry: unknown): entry is ErrorEntry {
  return (
    typeof entry === 'object' &&
    entry !== null &&
    'message' in entry &&
    typeof entry.message === 'string' &&
    (!('field' in entry) || typeof entry.field === 'string') &&
    (!('rule' in entry) || typeof entry.rule === 'string')
  );
}

async function readErrors(response: Response): Promise<ErrorEntry[]> {
  try {
    const errorBody = await response.json();

    return Array.isArray(errorBody?.errors) ? errorBody.errors.filter(isErrorEntry) : [];
  } catch {
    // An empty or proxy HTML answer has no error body; the status alone tells what happened.
    return [];
  }
}

/** Orval's mutator; a 403 mutation is resent once, since an expired session fails CSRF first. */
export async function request<ResponseBody>(
  url: string,
  options: RequestInit
): Promise<ResponseBody> {
  const method = options.method ?? 'GET';
  let response = await send(url, options);

  if (response.status === 403 && method !== 'GET') {
    response = await send(url, options);
  }

  if (response.status === 401) {
    unauthorizedListeners.forEach((listener) => listener());
  }

  if (!response.ok) {
    throw new ApiError(method, url, response.status, await readErrors(response));
  }

  return JSON.parse((await response.text()) || 'null');
}
