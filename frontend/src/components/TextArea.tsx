import React from 'react';
import {cn} from '@/utils/cn';
import styles from '@/components/TextArea.module.css';

type TextAreaProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function TextArea({label, value, onChange, error}: TextAreaProps) {
  const id = React.useId();
  const errorId = `${id}-error`;

  return (
    <div className={cn(styles.field, error && styles.invalid)}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.box}>
        <textarea
          id={id}
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
