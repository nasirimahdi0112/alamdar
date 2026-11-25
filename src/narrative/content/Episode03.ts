import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۳: «خیابان‌های بیدار» (پرده اول)
 * معرفی مهدی آتش‌نشان، اولین بمباران نزدیک و عملیات نجات خانواده از زیر آوار.
 */
function buildEpisode03Tree() {
  return new DialogueWriter(
    'ep03_awake_streets',
    'خیابان‌های بیدار',
    'معرفی مهدی آتش‌نشان در میانه بمباران نزدیک و نجات یک خانواده از زیر آوار.',
    3,
    1
  )
    .addTags('اصلی', 'مهدی', 'نجات')
    .event(
      'ep03_1',
      'انفجاری نزدیک در بلوار شرقی گرد و غبار سفید را به هوا می‌فرستد. آژیر خودروی آتش‌نشانی نزدیک می‌شود.',
      'ep03_2',
      [{ type: 'TriggerEvent', params: { eventName: 'EXPLOSION' } }],
      'explosion_close'
    )
    .text(
      'ep03_2',
      'MEHDI',
      'راه رو باز کنید! یه خانواده طبقه پایین گیر افتادن. هر کی می‌تونه بیاد کمک، سریع!',
      'ep03_3',
      { emotion: 'angry' }
    )
    .choice(
      'ep03_3',
      'MEHDI',
      'دود خیابان را پر کرده. چطور به مهدی کمک می‌کنی؟',
      [
        {
          id: 'ep03_c_dig',
          text: 'مستقیم کنار مهدی برو و در کنار زدن آوار کمک کن',
          nextNode: 'ep03_4a',
          priority: 3,
          patternTag: 'heroic',
          effects: [
            { type: 'SetFlag', params: { flag: 'خانواده_نجات_یافت', flagValue: true } },
            { type: 'ChangeRelationship', params: { characterId: 'MEHDI', delta: 15 } },
            { type: 'ChangeMorale', params: { delta: 10 } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 8 } },
          ],
        },
        {
          id: 'ep03_c_organize',
          text: 'جمعیت را سازماندهی کن تا زنجیره انسانی بسازند',
          nextNode: 'ep03_4b',
          priority: 2,
          patternTag: 'social',
          effects: [
            { type: 'SetFlag', params: { flag: 'خانواده_نجات_یافت', flagValue: true } },
            { type: 'ChangeRelationship', params: { characterId: 'MEHDI', delta: 12 } },
            { type: 'ChangeMorale', params: { delta: 12 } },
            { type: 'ChangeCrowdBehavior', params: { behavior: 'GATHER' } },
          ],
        },
        {
          id: 'ep03_c_flag_beacon',
          text: 'پرچم را بالا نگه دار تا امدادگران مسیر را در دود ببینند',
          nextNode: 'ep03_4c',
          priority: 1,
          patternTag: 'bold',
          effects: [
            { type: 'SetFlag', params: { flag: 'خانواده_نجات_یافت', flagValue: true } },
            { type: 'ChangeRelationship', params: { characterId: 'MEHDI', delta: 8 } },
            { type: 'ChangeMorale', params: { delta: 9 } },
          ],
        },
      ],
      { emotion: 'fearful' }
    )
    .text('ep03_4a', 'MEHDI', 'دستت درد نکنه! نفس می‌کشن، بچه سالمه... تو دل شیر داری رفیق.', 'ep03_end', { emotion: 'happy' })
    .text('ep03_4b', 'MEHDI', 'این زنجیره انسانی کار ده تا جرثقیل رو کرد! مردم این شهر بی‌نظیرن.', 'ep03_end', { emotion: 'happy' })
    .text('ep03_4c', 'MEHDI', 'نور چراغ‌ها که به پرچم خورد، مسیر آمبولانس باز شد. کارت عالی بود.', 'ep03_end', { emotion: 'happy' })
    .end(
      'ep03_end',
      'NARRATOR',
      'مادر و کودک در آغوش هم بیرون آمدند و کف زدن مردم، سکوت پس از انفجار را شکست.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'همراهی با مهدی آتش‌نشان در نجات یک خانواده از زیر آوار بلوار شرقی.',
            characterId: 'MEHDI',
            memoryImportance: 5,
            memoryTags: ['مهدی', 'نجات', 'اپیزود۳'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep04_rain_flag' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_03: EpisodeData = {
  number: 3,
  act: 1,
  actTitle: 'پرده اول',
  title: 'خیابان‌های بیدار',
  summary: 'معرفی مهدی آتش‌نشان، اولین بمباران نزدیک و عملیات نجات خانواده از زیر آوار.',
  estimatedMinutes: 45,
  openingTreeId: 'ep03_awake_streets',
  teaserNext: 'در اپیزود بعد: باران سنگین پاییزی آغاز می‌شود و فاطمه معلم محله به صحنه می‌آید.',
  trees: [buildEpisode03Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard'],
};
