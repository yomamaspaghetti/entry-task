import {Exception} from '@adonisjs/core/exceptions';

export default class TodoNotFoundException extends Exception {
  static status = 404;
  static code = 'E_TODO_NOT_FOUND';
  static message = 'Todo not found';
}
