import type { Metadata } from 'next';
import { fraunces } from '@/app/font-latin';
import '@/app/front-fonts/front-fonts.css';
import { Lost } from '@/components/site/Lost';
import { RootShell } from '@/components/site/RootShell';

export const metadata: Metadata = { title: 'Not found · Karuta Town' };

export default function GlobalNotFound() {
  return (
    <RootShell lang="en" fonts={fraunces.variable}>
      <Lost />
    </RootShell>
  );
}
