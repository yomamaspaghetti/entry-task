import {useMutation, useQueryClient} from '@tanstack/react-query';
import {ApiError} from '@/api/client';
import type {Todo} from '@/api/generated/zentask.schemas';
import {
  deleteTodo,
  getGetTodoQueryKey,
  getListTodosQueryKey,
  useUpdateTodo,
} from '@/api/generated/zentask';

/** Puts each saved todo into the cached list and the cached todo, so a screen showing either updates. */
export function useUpdateCachedTodo() {
  const queryClient = useQueryClient();

  return useUpdateTodo({
    mutation: {
      onSuccess: (saved) => {
        queryClient.setQueryData<Todo[]>(getListTodosQueryKey(), (todos) =>
          todos?.map((cachedTodo) => (cachedTodo.key === saved.key ? saved : cachedTodo))
        );
        queryClient.setQueryData<Todo>(getGetTodoQueryKey(saved.key), saved);
      },
    },
  });
}

/** Resolves once the todo is gone, even if deleted earlier, and drops it from the cached list. */
export function useDeleteCachedTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (key: string) => {
      try {
        await deleteTodo(key);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) {
          throw error;
        }
      }
    },
    onSuccess: (_, key) => {
      queryClient.setQueryData<Todo[]>(getListTodosQueryKey(), (todos) =>
        todos?.filter((cachedTodo) => cachedTodo.key !== key)
      );
    },
  });
}
