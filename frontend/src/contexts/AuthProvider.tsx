import React from 'react';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {ApiError, onUnauthorized} from '@/api/client';
import type {User} from '@/api/generated/zentask.schemas';
import {getCurrentUser, getGetCurrentUserQueryKey} from '@/api/generated/zentask';
import {RetryAlert} from '@/components/Alert';
import {Spinner} from '@/components/Spinner';
import styles from '@/contexts/AuthProvider.module.css';

type AuthContextValue = {
  user: User | null;
  setUser: (user: User | null) => void;
  /** A 401 signed the user out; the next sign-in or sign-out clears it. */
  sessionEnded: boolean;
};

const AuthContext = React.createContext<AuthContextValue | null>(null);

/** Asks once who is signed in and renders children only then; any later 401 signs the user out. */
export function AuthProvider({children}: {children: React.ReactNode}) {
  const queryClient = useQueryClient();
  const currentUserQuery = useQuery({
    queryKey: getGetCurrentUserQueryKey(),
    queryFn: async ({signal}): Promise<User | null> => {
      try {
        return await getCurrentUser({signal});
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }

        throw error;
      }
    },
  });

  const [sessionEnded, setSessionEnded] = React.useState<boolean>(false);

  function setUser(user: User | null) {
    setSessionEnded(false);
    queryClient.setQueryData<User | null>(getGetCurrentUserQueryKey(), user);
  }

  React.useEffect(
    () =>
      onUnauthorized(() => {
        if (queryClient.getQueryData<User | null>(getGetCurrentUserQueryKey())) {
          setSessionEnded(true);
        }

        queryClient.setQueryData<User | null>(getGetCurrentUserQueryKey(), null);
      }),
    [queryClient]
  );

  if (currentUserQuery.isPending) {
    return <Spinner />;
  }

  if (currentUserQuery.isError) {
    return (
      <div className={styles.failed}>
        <RetryAlert error={currentUserQuery.error} onRetry={() => currentUserQuery.refetch()} />
      </div>
    );
  }

  return (
    <AuthContext value={{user: currentUserQuery.data, setUser, sessionEnded}}>
      {children}
    </AuthContext>
  );
}

export function useAuth(): AuthContextValue {
  const auth = React.useContext(AuthContext);

  if (auth === null) {
    throw new Error('useAuth needs an AuthProvider above it');
  }

  return auth;
}

/** The signed-in user, for pages that only render on a signed-in route. */
export function useUser(): User {
  const {user} = useAuth();

  if (user === null) {
    throw new Error('useUser needs a signed-in user; render the page on a signed-in route');
  }

  return user;
}
