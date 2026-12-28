import { Lessons } from '@/components/lessons/Lessons';
import { lessonsMetadata } from '@/components/lessons/metadata';

export const metadata = lessonsMetadata('ja');

export default function JapaneseLessonsPage() {
  return <Lessons lang="ja" />;
}
