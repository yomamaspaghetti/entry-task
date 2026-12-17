import type User from '@/app/models/User.model';
import {BaseTransformer} from '@adonisjs/core/transformers';

export default class UserTransformer extends BaseTransformer<User> {
  toObject() {
    return this.pick(this.resource, ['username']);
  }
}
