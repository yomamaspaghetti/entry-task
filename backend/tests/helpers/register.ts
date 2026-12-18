import User from '@/app/models/User.model';

export default class RegisterHelper {
  static async listRegisteredUsernames() {
    const users = await User.query().orderBy('id');

    return users.map((user) => user.username);
  }
}
