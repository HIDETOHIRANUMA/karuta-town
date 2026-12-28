import { Suspense } from 'react';
import { AppHeader } from '@/components/app/AppHeader';
import { AuthForm } from '@/components/app/AuthForm';
import styles from '@/components/app/auth.module.css';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <>
      <AppHeader />
      <main className={styles.wrap}>
        <Suspense>
          <AuthForm mode="signin" />
        </Suspense>
      </main>
    </>
  );
}
