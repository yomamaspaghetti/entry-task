import {inject} from '@adonisjs/core';
import type {HttpContext} from '@adonisjs/http-server';
import TodoService from '@/app/services/Todo.service';
import TodoTransformer from '@/app/transformers/Todo.transformer';
import {createTodoValidator, updateTodoValidator} from '@/app/validators/Todo.validator';

@inject()
export default class TodosController {
  constructor(protected todoService: TodoService) {}

  async index({auth}: HttpContext) {
    const todos = await this.todoService.listOwn(auth.getUserOrFail());

    return todos.map((todo) => new TodoTransformer(todo).toObject());
  }

  async store({request, response, auth}: HttpContext) {
    const newTodo = await request.validateUsing(createTodoValidator);
    const todo = await this.todoService.create(auth.getUserOrFail(), newTodo);

    return response.created(new TodoTransformer(todo).toObject());
  }

  async show({params, auth}: HttpContext) {
    const todo = await this.todoService.findOwn(auth.getUserOrFail(), params.key);

    return new TodoTransformer(todo).toObject();
  }

  async update({request, params, auth}: HttpContext) {
    const changes = await request.validateUsing(updateTodoValidator);
    const todo = await this.todoService.update(auth.getUserOrFail(), params.key, changes);

    return new TodoTransformer(todo).toObject();
  }

  async destroy({params, response, auth}: HttpContext) {
    await this.todoService.delete(auth.getUserOrFail(), params.key);

    return response.noContent();
  }
}
