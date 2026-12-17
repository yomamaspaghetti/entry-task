import React from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import {ApiError} from '@/api/client';
import type {Todo} from '@/api/generated/zentask.schemas';
import {useCreateTodo} from '@/api/generated/zentask';
import {useUpdateCachedTodo} from '@/api/todos';
import {useUser} from '@/contexts/AuthProvider';
import {ErrorAlert} from '@/components/Alert';
import {Button} from '@/components/Button';
import {Card} from '@/components/Card';
import {Heading} from '@/components/Heading';
import {TextArea} from '@/components/TextArea';
import {RoutedTodoState} from '@/components/RoutedTodoState';
import {TextField} from '@/components/TextField';
import {TopBar} from '@/components/TopBar';
import {useRoutedTodo} from '@/hooks/useRoutedTodo';
import styles from '@/pages/TodoForm.module.css';
import {hasUnsavedChanges} from '@/utils/hasUnsavedChanges';
import {toError} from '@/utils/toError';

type TodoInput = Pick<Todo, 'title' | 'description'>;

type FieldErrors = {title?: string; description?: string};

// Mirror backend/app/validators/Todo.validator.ts, which checks the trimmed values.
const TITLE_MAX_LENGTH = 255;
const DESCRIPTION_MAX_LENGTH = 5000;

export function TodoForm() {
  const {t} = useTranslation();
  const {username} = useUser();
  const createTodo = useCreateTodo();

  return (
    <>
      <Helmet title={t('todoForm.newTitle')} />
      <TopBar username={username} />
      <Card>
        <TodoFields
          heading={t('todoForm.newTitle')}
          saved={{title: '', description: ''}}
          submitLabel={t('todoForm.create')}
          secondaryAction="cancel"
          send={(draft) => createTodo.mutateAsync({data: draft})}
        />
      </Card>
    </>
  );
}

export function EditTodoForm() {
  const {username} = useUser();
  const todoQuery = useRoutedTodo();

  return (
    <>
      <TopBar username={username} />
      <Card>
        <RoutedTodoState todoQuery={todoQuery}>
          {(todo) => <EditFields key={todo.key} todo={todo} />}
        </RoutedTodoState>
      </Card>
    </>
  );
}

function EditFields({todo}: {todo: Todo}) {
  const {t} = useTranslation();
  const updateTodo = useUpdateCachedTodo();

  return (
    <>
      <Helmet title={todo.title} />
      <TodoFields
        heading={todo.title}
        todoKey={todo.key}
        saved={{title: todo.title, description: todo.description}}
        submitLabel={t('todoForm.save')}
        secondaryAction="discard"
        send={(draft) => updateTodo.mutateAsync({key: todo.key, data: draft})}
      />
    </>
  );
}

type TodoFieldsProps = {
  heading: string;
  todoKey?: string;
  saved: TodoInput;
  submitLabel: string;
  /** Cancel returns to the list; Discard restores the saved values and stays. */
  secondaryAction: 'cancel' | 'discard';
  send: (draft: TodoInput) => Promise<unknown>;
};

function TodoFields({
  heading,
  todoKey,
  saved,
  submitLabel,
  secondaryAction,
  send,
}: TodoFieldsProps) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const [draft, setDraft] = React.useState<TodoInput>(saved);
  const [titleTouched, setTitleTouched] = React.useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [failure, setFailure] = React.useState<Error | null>(null);
  const [sending, setSending] = React.useState<boolean>(false);

  const titleBlank = draft.title.trim() === '';
  const titleTooLong = draft.title.trim().length > TITLE_MAX_LENGTH;
  const descriptionTooLong = draft.description.trim().length > DESCRIPTION_MAX_LENGTH;
  const valid = !titleBlank && !titleTooLong && !descriptionTooLong;
  const canSubmit = valid && hasUnsavedChanges(draft, saved) && !sending;

  function getTitleError() {
    if (titleTooLong) {
      return t('field.tooLong', {max: TITLE_MAX_LENGTH});
    }

    return titleTouched && titleBlank ? t('field.mandatory') : fieldErrors.title;
  }

  function change(changedFields: Partial<TodoInput>) {
    setDraft({...draft, ...changedFields});
  }

  function goBackToList() {
    navigate('/');
  }

  function discard() {
    setDraft(saved);
    setTitleTouched(false);
    setFieldErrors({});
    setFailure(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setFieldErrors({});
    setFailure(null);
    setSending(true);
    await sendDraft();
  }

  async function sendDraft() {
    try {
      await send(draft);
      goBackToList();
    } catch (error) {
      showFailure(error);
      setSending(false);
    }
  }

  function showFailure(error: unknown) {
    const serverTitleError = findServerMessage(error, 'title');
    const serverDescriptionError = findServerMessage(error, 'description');

    if (serverTitleError || serverDescriptionError) {
      setFieldErrors({title: serverTitleError, description: serverDescriptionError});
    } else {
      setFailure(toError(error));
    }
  }

  return (
    <>
      {failure && <ErrorAlert error={failure} />}
      <Heading title={heading} todoKey={todoKey} onBack={goBackToList} />
      <form onSubmit={submit} noValidate>
        <TextField
          label={t('todoForm.title')}
          value={draft.title}
          onChange={(title) => {
            change({title});
            setTitleTouched(true);
          }}
          error={getTitleError()}
          required
        />
        <TextArea
          label={t('todoForm.description')}
          value={draft.description}
          onChange={(description) => change({description})}
          error={
            descriptionTooLong
              ? t('field.tooLong', {max: DESCRIPTION_MAX_LENGTH})
              : fieldErrors.description
          }
        />
        <div className={styles.actions}>
          {secondaryAction === 'cancel' ? (
            <Button variant="ghost" onClick={goBackToList}>
              {t('todoForm.cancel')}
            </Button>
          ) : (
            <Button variant="ghost" onClick={discard}>
              {t('todoForm.discard')}
            </Button>
          )}
          <Button type="submit" disabled={!canSubmit}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </>
  );
}

function findServerMessage(error: unknown, field: keyof FieldErrors): string | undefined {
  if (!(error instanceof ApiError) || error.status !== 422) {
    return undefined;
  }

  return error.findFieldMessage(field);
}
