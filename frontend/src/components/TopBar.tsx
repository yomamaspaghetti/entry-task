import {useTranslation} from 'react-i18next';
import {useLogout} from '@/api/generated/zentask';
import {useAuth} from '@/contexts/AuthProvider';
import logo from '@/assets/logo-wordmark.svg';
import {ErrorAlert} from '@/components/Alert';
import {useMenu} from '@/hooks/useMenu';
import styles from '@/components/TopBar.module.css';

export function TopBar({username}: {username: string}) {
  const {t} = useTranslation();
  const {setUser} = useAuth();
  const logoutMutation = useLogout();
  const {open: menuOpen, setOpen: setMenuOpen, buttonRef, containerProps} = useMenu();

  function logOut() {
    logoutMutation.mutate(undefined, {
      onSuccess: () => setUser(null),
      onError: () => setMenuOpen(false),
    });
  }

  return (
    <>
      <header className={styles.bar}>
        <img src={logo} alt={t('app.title')} className={styles.logo} />
        <div className={styles.account} {...containerProps}>
          <button
            ref={buttonRef}
            type="button"
            className={styles.user}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className={styles.avatar} aria-hidden="true">
              {username.slice(0, 2).toUpperCase()}
            </span>
            <span className={styles.name}>{username}</span>
          </button>
          {menuOpen && (
            <div role="menu" className={styles.menu}>
              <button
                type="button"
                role="menuitem"
                className={styles.item}
                onClick={logOut}
                disabled={logoutMutation.isPending}
                autoFocus
              >
                {t('user.logOut')}
              </button>
            </div>
          )}
        </div>
      </header>
      {logoutMutation.isError && <ErrorAlert error={logoutMutation.error} />}
    </>
  );
}
