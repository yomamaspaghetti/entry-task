import {middleware} from '@/start/kernel';
import router from '@adonisjs/core/services/router';

const AuthController = () => import('@/app/controllers/Auth.controller');
const TodosController = () => import('@/app/controllers/Todos.controller');

router
  .group(() => {
    router.post('register', [AuthController, 'register']);
    router.post('login', [AuthController, 'login']);
    router.post('logout', [AuthController, 'logout']);
    router.get('me', [AuthController, 'me']).use(middleware.auth());
  })
  .prefix('/api/auth');

router
  .group(() => {
    router.get('/', [TodosController, 'index']);
    router.post('/', [TodosController, 'store']);
    router.get(':key', [TodosController, 'show']);
    router.patch(':key', [TodosController, 'update']);
    router.delete(':key', [TodosController, 'destroy']);
  })
  .prefix('/api/todos')
  .use(middleware.auth());
