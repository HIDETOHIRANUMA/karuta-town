import type { Metadata } from 'next';
import { Lessons } from '@/components/lessons/Lessons';
import { LESSONS } from '@/content/lessons';

export const metadata: Metadata = { title: LESSONS.ja.pageTitle, description: LESSONS.ja.description };

export default function JapaneseLessonsPage() {
  return <Lessons lang="ja" />;
}
