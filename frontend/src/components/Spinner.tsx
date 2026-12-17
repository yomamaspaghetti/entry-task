import {useTranslation} from 'react-i18next';
import styles from '@/components/Spinner.module.css';

export function Spinner() {
  const {t} = useTranslation();

  return (
    <div role="status" className={styles.spinner}>
      <span className={styles.wheel} aria-hidden="true" />
      <span className={styles.label}>{t('status.loading')}</span>
    </div>
  );
}
