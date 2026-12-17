import {useTranslation} from 'react-i18next';
import backIcon from '@/assets/icons/icon-backwards.svg';
import styles from '@/components/Heading.module.css';

type HeadingProps = {title: string; todoKey?: string; onBack: () => void};

export function Heading({title, todoKey, onBack}: HeadingProps) {
  const {t} = useTranslation();

  return (
    <div className={styles.head}>
      <button type="button" className={styles.back} onClick={onBack}>
        <img src={backIcon} alt={t('action.back')} width={16} height={16} />
      </button>
      <h1 className={styles.heading}>{title}</h1>
      {todoKey && <span className={styles.key}>{todoKey}</span>}
    </div>
  );
}
