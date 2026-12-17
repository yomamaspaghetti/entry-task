import React from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {ApiError} from '@/api/client';
import type {LoginRequest, User} from '@/api/generated/zentask.schemas';
import {useAuth} from '@/contexts/AuthProvider';
import {Alert, ErrorAlert} from '@/components/Alert';
import {Button} from '@/components/Button';
import {Card} from '@/components/Card';
import {TextField} from '@/components/TextField';
import {toError} from '@/utils/toError';
import logo from '@/assets/logo-wordmark.svg';
import styles from '@/pages/CredentialsPage.module.css';

type FieldErrors = {username?: string; password?: string};

type CredentialsPageProps = {
  title: string;
  intro: string;
  /** Says why the user landed here, until a failed submit shows its own alert. */
  notice?: string;
  submitLabel: string;
  passwordAutoComplete: 'current-password' | 'new-password';
  /** Gets the values as typed: the server trims the username, and the password must reach it untouched. */
  send: (credentials: LoginRequest) => Promise<User>;
  footer: React.ReactNode;
};

/** Checks only that both fields are filled; the server's 422 messages show under their fields. */
export function CredentialsPage({
  title,
  intro,
  notice,
  submitLabel,
  passwordAutoComplete,
  send,
  footer,
}: CredentialsPageProps) {
  const {t} = useTranslation();
  const {setUser} = useAuth();
  const [username, setUsername] = React.useState<string>('');
  const [password, setPassword] = React.useState<string>('');
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [failure, setFailure] = React.useState<Error | null>(null);
  const [sending, setSending] = React.useState<boolean>(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing: FieldErrors = {
      ...(username.trim() === '' && {username: t('field.mandatory')}),
      ...(password === '' && {password: t('field.mandatory')}),
    };

    setFieldErrors(missing);
    setFailure(null);

    if (missing.username || missing.password) {
      return;
    }

    setSending(true);
    await sendCredentials();
  }

  async function sendCredentials() {
    try {
      setUser(await send({username, password}));
    } catch (error) {
      showFailure(error);
      setSending(false);
    }
  }

  function showFailure(error: unknown) {
    if (error instanceof ApiError && error.status === 422) {
      setFieldErrors({
        username: error.findFieldMessage('username'),
        password: error.findFieldMessage('password'),
      });
    } else {
      setFailure(toError(error));
    }
  }

  return (
    <div className={styles.center}>
      <Helmet title={title} />
      <img src={logo} alt={t('app.title')} className={styles.logo} />
      <Card>
        {failure ? (
          <ErrorAlert error={failure} />
        ) : (
          notice && (
            <Alert>
              <p>{notice}</p>
            </Alert>
          )
        )}
        <h1 className={styles.heading}>{title}</h1>
        <p className={styles.intro}>{intro}</p>
        <form onSubmit={submit} noValidate>
          <TextField
            label={t('field.username')}
            value={username}
            onChange={setUsername}
            error={fieldErrors.username}
            autoComplete="username"
            required
          />
          <TextField
            label={t('field.password')}
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            type="password"
            autoComplete={passwordAutoComplete}
            required
          />
          <Button type="submit" fullWidth disabled={sending}>
            {submitLabel}
          </Button>
        </form>
        <p className={styles.footer}>{footer}</p>
      </Card>
    </div>
  );
}
