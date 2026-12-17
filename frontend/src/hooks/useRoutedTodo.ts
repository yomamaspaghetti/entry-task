import {useParams} from 'react-router';
import {useGetTodo} from '@/api/generated/zentask';

export function useRoutedTodo() {
  const {key} = useParams();

  if (key === undefined) {
    throw new Error('useRoutedTodo needs a route with a :key parameter');
  }

  // Orval puts the key in the path raw and the router decoded it, so `../auth/me` would escape.
  return useGetTodo(encodeURIComponent(key));
}
