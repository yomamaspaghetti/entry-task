import {DateTime} from 'luxon';
import {BaseModel, column, computed} from '@adonisjs/lucid/orm';
import TodoKeyService from '@/app/services/TodoKey.service';

export default class Todo extends BaseModel {
  @column({isPrimary: true})
  declare id: number;

  @column()
  declare userId: number;

  /** The pg driver reads a bigint column as a string, which the next key's `+ 1` would concatenate. */
  @column({consume: (value: string) => Number(value)})
  declare keyNumber: number;

  @computed()
  get key() {
    return new TodoKeyService().format(this.keyNumber);
  }

  @column()
  declare title: string;

  @column()
  declare description: string;

  @column()
  declare completed: boolean;

  @column.dateTime({autoCreate: true})
  declare createdAt: DateTime;

  @column.dateTime({autoCreate: true, autoUpdate: true})
  declare updatedAt: DateTime;

  @column.dateTime()
  declare deletedAt: DateTime | null;
}
