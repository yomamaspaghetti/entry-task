import {useMenu} from '@/hooks/useMenu';
import {cn} from '@/utils/cn';
import styles from '@/components/QuickActionsMenu.module.css';

export type QuickAction = {label: string; onSelect: () => void; danger?: boolean};

type QuickActionsMenuProps = {
  /** Names the button that opens the menu, which shows only an icon. */
  label: string;
  actions: QuickAction[];
  disabled?: boolean;
};

/** Choosing an action closes the menu before its `onSelect` runs. */
export function QuickActionsMenu({label, actions, disabled = false}: QuickActionsMenuProps) {
  const {open, setOpen, buttonRef, containerProps} = useMenu();

  function choose(action: QuickAction) {
    setOpen(false);
    action.onSelect();
  }

  return (
    <div className={styles.quickActions} {...containerProps}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.icon} aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className={styles.menu}>
          {actions.map((action, index) => (
            <button
              key={action.label}
              type="button"
              role="menuitem"
              className={cn(styles.item, action.danger && styles.danger)}
              onClick={() => choose(action)}
              autoFocus={index === 0}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
