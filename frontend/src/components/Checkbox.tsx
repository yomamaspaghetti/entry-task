import styles from '@/components/Checkbox.module.css';

type CheckboxProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Shows `label` beside the box; otherwise it names the checkbox for screen readers only. */
  showLabel?: boolean;
};

export function Checkbox({
  label,
  checked,
  onChange,
  disabled = false,
  showLabel = false,
}: CheckboxProps) {
  const box = (
    <span className={styles.box}>
      <input
        type="checkbox"
        className={styles.input}
        aria-label={showLabel ? undefined : label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.mark} aria-hidden="true" />
    </span>
  );

  if (!showLabel) {
    return box;
  }

  return (
    <label className={styles.labelled}>
      {box}
      {label}
    </label>
  );
}
