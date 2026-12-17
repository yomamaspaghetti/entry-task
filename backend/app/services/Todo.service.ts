import db from '@adonisjs/lucid/services/db';
import {DateTime} from 'luxon';
import type {Infer} from '@vinejs/vine/types';
import Todo from '@/app/models/Todo.model';
import User from '@/app/models/User.model';
import TodoKeyService from '@/app/services/TodoKey.service';
import TodoNotFoundException from '@/app/exceptions/TodoNotFound.exception';
import type {createTodoValidator, updateTodoValidator} from '@/app/validators/Todo.validator';

/** Constructs TodoKeyService as the Todo model must, since Lucid models get no injection. */
export default class TodoService {
  private todoKeyService = new TodoKeyService();

  async listOwn(user: User) {
    return this.queryUndeletedTodos(user).orderBy('id');
  }

  /** Own todos only: another user's answers a missing one's 404; bigint key_number fits any key. */
  async findOwn(user: User, key: string) {
    const keyNumber = this.todoKeyService.parseKey(key);
    const todo =
      keyNumber === null
        ? null
        : await this.queryUndeletedTodos(user).where('key_number', keyNumber).first();

    if (!todo) {
      throw new TodoNotFoundException();
    }

    return todo;
  }

  /** Counts deleted todos, so no key returns; the user-row lock makes a concurrent create wait. */
  async create(user: User, newTodo: Infer<typeof createTodoValidator>) {
    return db.transaction(async (transaction) => {
      await User.query({client: transaction}).where('id', user.id).forUpdate().firstOrFail();
      const highestKeyTodo = await Todo.query({client: transaction})
        .where('user_id', user.id)
        .orderBy('key_number', 'desc')
        .first();
      const keyNumber = (highestKeyTodo?.keyNumber ?? 0) + 1;

      return Todo.create(
        {
          title: newTodo.title,
          description: newTodo.description ?? '',
          userId: user.id,
          keyNumber,
          completed: false,
        },
        {client: transaction}
      );
    });
  }

  async update(user: User, key: string, changes: Infer<typeof updateTodoValidator>) {
    const {description, ...otherChanges} = changes;
    const todo = await this.findOwn(user, key);

    todo.merge(otherChanges);

    if (description !== undefined) {
      todo.description = description ?? '';
    }

    await todo.save();

    return todo;
  }

  async delete(user: User, key: string) {
    const todo = await this.findOwn(user, key);

    todo.deletedAt = DateTime.now();
    await todo.save();
  }

  /** Every query that serves a todo starts here, so a deleted one answers 404 and is not listed. */
  private queryUndeletedTodos(user: User) {
    return user.related('todos').query().whereNull('deleted_at');
  }
}
