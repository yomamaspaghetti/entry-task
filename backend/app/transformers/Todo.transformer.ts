import type Todo from '@/app/models/Todo.model';
import {BaseTransformer} from '@adonisjs/core/transformers';

export default class TodoTransformer extends BaseTransformer<Todo> {
  toObject() {
    return {
      ...this.pick(this.resource, ['key', 'title', 'description', 'completed']),
      createdAt: this.resource.createdAt.toUTC().toISO(),
      updatedAt: this.resource.updatedAt.toUTC().toISO(),
    };
  }
}
