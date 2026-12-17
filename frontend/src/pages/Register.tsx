import {Trans, useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useRegister} from '@/api/generated/zentask';
import {CredentialsPage} from '@/pages/CredentialsPage';

export function Register() {
  const {t} = useTranslation();
  const register = useRegister();

  return (
    <CredentialsPage
      title={t('register.title')}
      intro={t('register.intro')}
      submitLabel={t('register.submit')}
      passwordAutoComplete="new-password"
      send={(credentials) => register.mutateAsync({data: credentials})}
      footer={<Trans i18nKey="register.toLogin" components={{a: <Link to="/login" />}} />}
    />
  );
}
