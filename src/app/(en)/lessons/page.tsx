import { Lessons } from '@/components/lessons/Lessons';
import { lessonsMetadata } from '@/components/lessons/metadata';

export const metadata = lessonsMetadata('en');

export default function EnglishLessonsPage() {
  return <Lessons lang="en" />;
}
