import {Trans, useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useLogin} from '@/api/generated/zentask';
import {useAuth} from '@/contexts/AuthProvider';
import {CredentialsPage} from '@/pages/CredentialsPage';

export function Login() {
  const {t} = useTranslation();
  const login = useLogin();
  const {sessionEnded} = useAuth();

  return (
    <CredentialsPage
      title={t('login.title')}
      intro={t('login.intro')}
      notice={sessionEnded ? t('login.sessionEnded') : undefined}
      submitLabel={t('login.submit')}
      passwordAutoComplete="current-password"
      send={(credentials) => login.mutateAsync({data: credentials})}
      footer={<Trans i18nKey="login.toRegister" components={{a: <Link to="/register" />}} />}
    />
  );
}
