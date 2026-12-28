import { Suspense } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { AuthForm } from '@/components/app/AuthForm';
import styles from '@/components/app/auth.module.css';
import { titled } from '@/lib/i18n/server';

export const generateMetadata = titled('auth.signUp');

export default function SignupPage() {
  return (
    <>
      <AppHeader />
      <main className={styles.wrap}>
        <Suspense>
          <AuthForm mode="signup" />
        </Suspense>
      </main>
    </>
  );
}
