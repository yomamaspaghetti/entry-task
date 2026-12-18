import db from '@adonisjs/lucid/services/db';
import Browser from '@/tests/helpers/browser';

export default class TodosHelper {
  static async openSignedInBrowser(username: string) {
    const browser = await Browser.open();

    await browser.post('/api/auth/register', {username, password: 'correct horse'});

    return browser;
  }

  static async create(browser: Browser, title: string) {
    return browser.post('/api/todos', {title});
  }

  static getTodo(response: {body: unknown}) {
    if (Browser.isRecord(response.body)) {
      return response.body;
    }

    throw new Error(`Expected a todo, got ${JSON.stringify(response.body)}`);
  }

  static getKey(response: {body: unknown}) {
    return TodosHelper.getTodo(response).key;
  }

  static async listTodoFields(browser: Browser, field: string) {
    const response = await browser.get('/api/todos');

    if (!Array.isArray(response.body)) {
      throw new Error(`Expected a list, got ${JSON.stringify(response.body)}`);
    }

    return response.body.map((todo: unknown) => TodosHelper.getTodo({body: todo})[field]);
  }

  /** Inserts an open `Buy milk` todo dated 2026-01-01T00:00Z with a key number no request makes. */
  static async insertRow({username, keyNumber}: {username: string; keyNumber: number}) {
    const {id: userId} = await db.from('users').where('username', username).firstOrFail();

    await db.table('todos').insert({
      user_id: userId,
      key_number: keyNumber,
      title: 'Buy milk',
      description: '',
      completed: false,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    });
  }

  static async listStoredTitles() {
    const rows = await db.from('todos').select('title').orderBy('id');

    return rows.map((row) => row.title);
  }
}
