// The six cards of the lesson plan, read by the app's own voice. Made by npm run demo:clips.

import type { PlanSceneId } from '@/components/art/plan-scenes';
import type { Clip } from '@/components/voice/useClipPlayer';
import type { UiLang } from '@/lib/i18n/lang';
import generated from './lesson-clips.json';

export const lessonClipName = (lang: UiLang, scene: PlanSceneId) => `${lang}:${scene}`;

export const lessonClip = (lang: UiLang, scene: PlanSceneId): Clip => (generated as Record<string, Clip>)[lessonClipName(lang, scene)];
