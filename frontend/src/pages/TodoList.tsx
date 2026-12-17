import React from 'react';
import type {UseQueryResult} from '@tanstack/react-query';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Link, useNavigate} from 'react-router';
import type {Todo} from '@/api/generated/zentask.schemas';
import {useListTodos} from '@/api/generated/zentask';
import {useDeleteCachedTodo, useUpdateCachedTodo} from '@/api/todos';
import {useUser} from '@/contexts/AuthProvider';
import emptyImage from '@/assets/empty.svg';
import {ErrorAlert, RetryAlert} from '@/components/Alert';
import {Button} from '@/components/Button';
import {Card} from '@/components/Card';
import {Checkbox} from '@/components/Checkbox';
import {QuickActionsMenu} from '@/components/QuickActionsMenu';
import {Spinner} from '@/components/Spinner';
import {TopBar} from '@/components/TopBar';
import {useRunChanges} from '@/hooks/useRunChanges';
import {cn} from '@/utils/cn';
import styles from '@/pages/TodoList.module.css';

type RowActions = {
  isPending: (key: string) => boolean;
  setCompleted: (todo: Todo, completed: boolean) => void;
  remove: (todo: Todo) => void;
};

export function TodoList() {
  const {t} = useTranslation();
  const {username} = useUser();
  const navigate = useNavigate();
  const todosQuery = useListTodos();
  const updateTodo = useUpdateCachedTodo();
  const deleteTodo = useDeleteCachedTodo();
  const {failure, isPending, runChange} = useRunChanges();

  const actions: RowActions = {
    isPending,
    setCompleted: (todo, completed) =>
      runChange(todo.key, () => updateTodo.mutateAsync({key: todo.key, data: {completed}})),
    remove: (todo) => runChange(todo.key, () => deleteTodo.mutateAsync(todo.key)),
  };

  return (
    <>
      <Helmet title={t('todos.open')} />
      <TopBar username={username} />
      <Card>
        {failure && <ErrorAlert error={failure} />}
        <div className={styles.head}>
          <div>
            <h1 className={styles.greeting}>{t('todos.greeting', {username})}</h1>
            <p className={styles.date}>
              {new Intl.DateTimeFormat('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }).format(new Date())}
            </p>
          </div>
          <Button onClick={() => navigate('/todos/new')}>{t('todos.add')}</Button>
        </div>
        <TodosState todosQuery={todosQuery} actions={actions} />
      </Card>
    </>
  );
}

type TodosStateProps = {
  todosQuery: UseQueryResult<Todo[], unknown>;
  actions: RowActions;
};

function TodosState({todosQuery, actions}: TodosStateProps) {
  if (todosQuery.isPending) {
    return <Spinner />;
  }

  if (todosQuery.isError) {
    return <RetryAlert error={todosQuery.error} onRetry={() => todosQuery.refetch()} />;
  }

  return <Todos todos={todosQuery.data} actions={actions} />;
}

function Todos({todos, actions}: {todos: Todo[]; actions: RowActions}) {
  const {t} = useTranslation();
  const openTodos = todos.filter((todo) => !todo.completed);
  const completedTodos = todos.filter((todo) => todo.completed);

  return (
    <>
      {openTodos.length > 0 ? (
        <TodoSection title={t('todos.open')} todos={openTodos} actions={actions} />
      ) : (
        <div className={styles.empty}>
          <img src={emptyImage} alt={t('todos.empty.image')} width={150} height={130} />
          <strong className={styles.emptyTitle}>{t('todos.empty.title')}</strong>
          <span className={styles.emptyText}>{t('todos.empty.text')}</span>
        </div>
      )}
      {completedTodos.length > 0 && (
        <TodoSection title={t('todos.completed')} todos={completedTodos} actions={actions} />
      )}
    </>
  );
}

type TodoSectionProps = {title: string; todos: Todo[]; actions: RowActions};

function TodoSection({title, todos, actions}: TodoSectionProps) {
  const headingId = React.useId();

  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.sectionTitle}>
        {title}
      </h2>
      <ul>
        {todos.map((todo) => (
          <TodoItem key={todo.key} todo={todo} actions={actions} />
        ))}
      </ul>
    </section>
  );
}

function TodoItem({todo, actions}: {todo: Todo; actions: RowActions}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const changePending = actions.isPending(todo.key);
  const completionAction = todo.completed
    ? {label: t('todos.reopen'), onSelect: () => actions.setCompleted(todo, false)}
    : {label: t('todos.complete'), onSelect: () => actions.setCompleted(todo, true)};

  return (
    <li className={cn(styles.item, todo.completed && styles.done)}>
      <Checkbox
        label={t('todos.completedToggle', {title: todo.title})}
        checked={todo.completed}
        onChange={(completed) => actions.setCompleted(todo, completed)}
        disabled={changePending}
      />
      <div className={styles.body}>
        <p className={styles.title}>
          <Link to={`/todos/${encodeURIComponent(todo.key)}`} className={styles.open}>
            {todo.title}
          </Link>
          <span className={styles.key}>{todo.key}</span>
        </p>
        {todo.description && <p className={styles.description}>{todo.description}</p>}
      </div>
      <QuickActionsMenu
        label={t('todos.quickActions', {title: todo.title})}
        disabled={changePending}
        actions={[
          completionAction,
          {
            label: t('todos.edit'),
            onSelect: () => navigate(`/todos/${encodeURIComponent(todo.key)}/edit`),
          },
          {label: t('todos.delete'), onSelect: () => actions.remove(todo), danger: true},
        ]}
      />
    </li>
  );
}
