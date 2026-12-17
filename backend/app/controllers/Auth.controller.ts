import type {HttpContext} from '@adonisjs/http-server';
import User from '@/app/models/User.model';
import UserTransformer from '@/app/transformers/User.transformer';
import {loginValidator, registerValidator} from '@/app/validators/Auth.validator';

export default class AuthController {
  async me({auth}: HttpContext) {
    return new UserTransformer(auth.getUserOrFail()).toObject();
  }

  async register({request, response, auth}: HttpContext) {
    const {username, password} = await request.validateUsing(registerValidator);
    const user = await User.create({username, password});

    await auth.use('web').login(user);

    return response.created(new UserTransformer(user).toObject());
  }

  async login({request, auth}: HttpContext) {
    const {username, password} = await request.validateUsing(loginValidator);
    const user = await User.verifyCredentials(username, password);

    await auth.use('web').login(user);

    return new UserTransformer(user).toObject();
  }

  async logout({response, auth}: HttpContext) {
    await auth.use('web').logout();

    return response.noContent();
  }
}
