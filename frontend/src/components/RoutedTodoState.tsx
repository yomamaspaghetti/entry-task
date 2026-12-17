import type React from 'react';
import type {UseQueryResult} from '@tanstack/react-query';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import {ApiError} from '@/api/client';
import type {Todo} from '@/api/generated/zentask.schemas';
import {Alert, RetryAlert} from '@/components/Alert';
import {Button} from '@/components/Button';
import {Spinner} from '@/components/Spinner';

type RoutedTodoStateProps = {
  todoQuery: UseQueryResult<Todo, unknown>;
  children: (todo: Todo) => React.ReactNode;
};

export function RoutedTodoState({todoQuery, children}: RoutedTodoStateProps) {
  const {t} = useTranslation();
  const navigate = useNavigate();

  // The edit form finds the todo cached by the detail; its draft needs the fresh copy, so wait.
  if (todoQuery.isPending || todoQuery.isFetching) {
    return <Spinner />;
  }

  if (todoQuery.isError) {
    if (todoQuery.error instanceof ApiError && todoQuery.error.status === 404) {
      return (
        <Alert>
          <p>{t('todos.notFound')}</p>
          <Button variant="ghost" onClick={() => navigate('/')}>
            {t('todos.backToList')}
          </Button>
        </Alert>
      );
    }

    return <RetryAlert error={todoQuery.error} onRetry={() => todoQuery.refetch()} />;
  }

  return children(todoQuery.data);
}
