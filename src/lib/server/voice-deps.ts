import 'server-only';
import { serviceClient } from './backend';
import { storage, voice } from './aws';
import { LIMITS } from './env';
import { spend, thisMonth } from './limits';
import type { VoiceDeps } from './voice-pipeline';

/** The real stores behind voiceCard(), with the day's limits for this caller and deck. */
export function voiceDeps(limitSubjects: { user?: string; deck: string; ip?: string; voice: string }): VoiceDeps {
  return {
    exists: storage.exists,
    getText: storage.getText,
    put: storage.put,
    readUrl: (k) => storage.readUrl(k),
    synthesize: voice.synthesize,
    beforeSynthesis: async () => {
      if (limitSubjects.user) await spend(`user:${limitSubjects.user}`, 'voice', LIMITS.voicePerUser);
      if (limitSubjects.ip) await spend(`ip:${limitSubjects.ip}`, 'voice', LIMITS.listenPerIp);
      await spend(`deck:${limitSubjects.deck}`, 'voice', LIMITS.voicePerDeck);
      await spend('all', 'voice', LIMITS.voiceAll);
      await spend('all', 'voice', LIMITS.voiceMonth, thisMonth());
    },
    afterSynthesis: async (key, billed) => {
      await serviceClient().from('voice_clips').upsert({ key, voice: limitSubjects.voice, chars: billed }, { onConflict: 'key', ignoreDuplicates: true });
    },
  };
}
