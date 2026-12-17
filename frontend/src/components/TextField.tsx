import React from 'react';
import {useTranslation} from 'react-i18next';
import hideIcon from '@/assets/icons/icon-hide.svg';
import showIcon from '@/assets/icons/icon-show.svg';
import {cn} from '@/utils/cn';
import styles from '@/components/TextField.module.css';

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  /** A password field gets a button that shows and hides what was typed. */
  type?: 'text' | 'password';
  autoComplete?: string;
};

export function TextField({
  label,
  value,
  onChange,
  error,
  required = false,
  type = 'text',
  autoComplete,
}: TextFieldProps) {
  const {t} = useTranslation();
  const id = React.useId();
  const errorId = `${id}-error`;
  const [revealed, setRevealed] = React.useState<boolean>(false);

  return (
    <div className={cn(styles.field, error && styles.invalid)}>
      <label htmlFor={id} className={styles.label}>
        {required && (
          <span className={styles.required} aria-hidden="true">
            *{' '}
          </span>
        )}
        {label}
      </label>
      <div className={styles.box}>
        <input
          id={id}
          className={styles.input}
          type={type === 'password' && !revealed ? 'password' : 'text'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {type === 'password' && (
          <button type="button" className={styles.reveal} onClick={() => setRevealed(!revealed)}>
            <img
              src={revealed ? hideIcon : showIcon}
              alt={revealed ? t('field.hidePassword') : t('field.showPassword')}
              width={16}
              height={16}
            />
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
