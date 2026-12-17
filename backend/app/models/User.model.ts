import {DateTime} from 'luxon';
import hash from '@adonisjs/core/services/hash';
import {compose} from '@adonisjs/core/helpers';
import {BaseModel, column, hasMany} from '@adonisjs/lucid/orm';
import type {LucidModel} from '@adonisjs/lucid/types/model';
import type {HasMany} from '@adonisjs/lucid/types/relations';
import {withAuthFinder} from '@adonisjs/auth/mixins/lucid';
import Todo from '@/app/models/Todo.model';

const AuthFinder = withAuthFinder(() => hash.use(), {
  uids: ['username'],
  passwordColumnName: 'password',
});

export default class User extends compose(BaseModel, AuthFinder) {
  @column({isPrimary: true})
  declare id: number;

  @column()
  declare username: string;

  @column({serializeAs: null})
  declare password: string;

  @column.dateTime({autoCreate: true})
  declare createdAt: DateTime;

  @column.dateTime({autoCreate: true, autoUpdate: true})
  declare updatedAt: DateTime;

  @hasMany(() => Todo)
  declare todos: HasMany<typeof Todo>;

  /** A username is stored as typed and is unique whatever its letter case, so a login matches any case. */
  static findForAuth<T extends LucidModel>(this: T, _uids: string[], username: string) {
    return this.query().whereRaw('lower(username) = lower(?)', [username]).first();
  }
}
