import type { Metadata } from 'next';
import { Lost } from '@/components/site/Lost';
import { RootShell } from '@/components/site/RootShell';

export const metadata: Metadata = { title: 'Not found · Karuta Town' };

export default function GlobalNotFound() {
  return (
    <RootShell lang="en">
      <Lost />
    </RootShell>
  );
}
