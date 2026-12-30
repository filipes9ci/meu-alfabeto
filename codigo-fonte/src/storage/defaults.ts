import type { AppState } from '../engine/types.ts';
export const fresh = (): AppState => ({
  v: 2, onboarded: false, stars: 0, stats: {}, phases: {}, placement: [], days: [], storiesRead: [], items: [], equipped: null, trophies: [], learnedWith: [], offscreen: {}, myStories: [], createdAt: new Date().toISOString(),
  settings: { name: '', gender: 'a', letterCase: 'maiuscula', narration: true, effects: true, volume: 0.9, calm: false, level: 'auto', unlockAll: false, voice: 'luma', voiceName: '' },
});
