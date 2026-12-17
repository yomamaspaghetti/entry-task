import type {Todo} from '@/api/generated/zentask.schemas';

type TodoInput = Pick<Todo, 'title' | 'description'>;

/** Compares the draft as the server will store it, trimmed, so spaces alone never count as a change. */
export function hasUnsavedChanges(draft: TodoInput, saved: TodoInput): boolean {
  return draft.title.trim() !== saved.title || draft.description.trim() !== saved.description;
}
