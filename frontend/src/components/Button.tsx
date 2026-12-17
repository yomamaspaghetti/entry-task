import type React from 'react';
import {cn} from '@/utils/cn';
import styles from '@/components/Button.module.css';

type ButtonProps = React.ComponentPropsWithoutRef<'button'> & {
  variant?: 'primary' | 'ghost' | 'danger';
  fullWidth?: boolean;
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  className,
  type = 'button',
  ...buttonAttributes
}: ButtonProps) {
  const classes = cn(styles.button, styles[variant], fullWidth && styles.fullWidth, className);

  return <button type={type} className={classes} {...buttonAttributes} />;
}
