import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import type {Todo} from '@/api/generated/zentask.schemas';
import {useDeleteCachedTodo, useUpdateCachedTodo} from '@/api/todos';
import {useUser} from '@/contexts/AuthProvider';
import {ErrorAlert} from '@/components/Alert';
import {Button} from '@/components/Button';
import {Card} from '@/components/Card';
import {Checkbox} from '@/components/Checkbox';
import {Heading} from '@/components/Heading';
import {TopBar} from '@/components/TopBar';
import {RoutedTodoState} from '@/components/RoutedTodoState';
import {useRoutedTodo} from '@/hooks/useRoutedTodo';
import {useRunChanges} from '@/hooks/useRunChanges';
import styles from '@/pages/TodoDetail.module.css';

export function TodoDetail() {
  const {username} = useUser();
  const todoQuery = useRoutedTodo();

  return (
    <>
      <TopBar username={username} />
      <Card>
        <RoutedTodoState todoQuery={todoQuery}>
          {(todo) => <TodoDetailContent todo={todo} />}
        </RoutedTodoState>
      </Card>
    </>
  );
}

function TodoDetailContent({todo}: {todo: Todo}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const updateTodo = useUpdateCachedTodo();
  const deleteTodo = useDeleteCachedTodo();
  const {failure, isPending, runChange} = useRunChanges();

  const setCompleted = (completed: boolean) =>
    runChange(todo.key, () => updateTodo.mutateAsync({key: todo.key, data: {completed}}));

  const remove = () =>
    runChange(todo.key, async () => {
      await deleteTodo.mutateAsync(todo.key);
      navigate('/');
    });

  return (
    <>
      <Helmet title={todo.title} />
      {failure && <ErrorAlert error={failure} />}
      <Heading title={todo.title} todoKey={todo.key} onBack={() => navigate('/')} />
      <p className={styles.description}>
        {todo.description || <span className={styles.none}>{t('todoDetail.noDescription')}</span>}
      </p>
      <div className={styles.actions}>
        <Button onClick={() => navigate(`/todos/${encodeURIComponent(todo.key)}/edit`)}>
          {t('todoDetail.edit')}
        </Button>
        <Checkbox
          label={todo.completed ? t('todos.reopen') : t('todoDetail.complete')}
          checked={todo.completed}
          onChange={setCompleted}
          disabled={isPending(todo.key)}
          showLabel
        />
        <Button variant="danger" onClick={remove} disabled={isPending(todo.key)}>
          {t('todos.delete')}
        </Button>
      </div>
    </>
  );
}
