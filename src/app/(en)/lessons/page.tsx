import type { Metadata } from 'next';
import { Lessons } from '@/components/lessons/Lessons';
import { LESSONS } from '@/content/lessons';

export const metadata: Metadata = { title: LESSONS.en.pageTitle, description: LESSONS.en.description };

export default function EnglishLessonsPage() {
  return <Lessons lang="en" />;
}
