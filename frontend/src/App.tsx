import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Navigate, Outlet, Route, Routes} from 'react-router';
import {useAuth} from '@/contexts/AuthProvider';
import {Login} from '@/pages/Login';
import {Register} from '@/pages/Register';
import {TodoDetail} from '@/pages/TodoDetail';
import {EditTodoForm, TodoForm} from '@/pages/TodoForm';
import {TodoList} from '@/pages/TodoList';
import styles from '@/App.module.css';

function App() {
  const {i18n, t} = useTranslation();
  const {user} = useAuth();

  return (
    <>
      <Helmet
        titleTemplate={`%s - ${t('app.title')}`}
        defaultTitle={t('app.title')}
        htmlAttributes={{lang: i18n.language}}
      >
        <meta name="description" content={t('app.description')} />
      </Helmet>

      <main className={styles.page}>
        <Routes>
          <Route element={user ? <Navigate to="/" replace /> : <Outlet />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route element={user ? <Outlet /> : <Navigate to="/login" replace />}>
            <Route path="/" element={<TodoList />} />
            <Route path="/todos/new" element={<TodoForm />} />
            <Route path="/todos/:key" element={<TodoDetail />} />
            <Route path="/todos/:key/edit" element={<EditTodoForm />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}

export default App;
