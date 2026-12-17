import type React from 'react';
import {useTranslation} from 'react-i18next';
import {ApiError} from '@/api/client';
import {Button} from '@/components/Button';
import styles from '@/components/Alert.module.css';

export function Alert({children}: {children: React.ReactNode}) {
  return (
    <div role="alert" className={styles.alert}>
      {children}
    </div>
  );
}

export function ErrorAlert({error, children}: {error: unknown; children?: React.ReactNode}) {
  const {t} = useTranslation();
  const serverMessages =
    error instanceof ApiError ? error.errors.map((entry) => entry.message).join(' ') : '';
  const fallback = error instanceof ApiError ? t('error.unexpected') : t('error.unreachable');

  return (
    <Alert>
      <p>{serverMessages || fallback}</p>
      {children}
    </Alert>
  );
}

export function RetryAlert({error, onRetry}: {error: unknown; onRetry: () => void}) {
  const {t} = useTranslation();

  return (
    <ErrorAlert error={error}>
      <Button variant="ghost" onClick={onRetry}>
        {t('action.retry')}
      </Button>
    </ErrorAlert>
  );
}
