import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۹: «خاطره‌ها» (پرده دوم)
 * بازگشت به زندگی عادی، مرور خاطرات شب‌ها و دیدار مجدد شش شخصیت در میدان.
 */
function buildEpisode09Tree() {
  return new DialogueWriter(
    'ep09_memories',
    'خاطره‌ها',
    'دیدار مجدد شش شخصیت در خیابان آرام پس از جنگ و مرور خاطرات شب‌های گذشته.',
    9,
    2
  )
    .addTags('اصلی', 'خاطره‌ها', 'دیدار')
    .text('ep09_1', 'FATEMEH', 'چای دوباره روی سماور جوش آمده. باورتان می‌شود حالا بدون ترس از آژیر کنار هم نشسته‌ایم؟', 'ep09_2', { emotion: 'happy' })
    .text('ep09_2', 'MEHDI', 'کلاه ایمنی رو گذاشتم کنار، ولی هنوز هر وقت از این کوچه رد می‌شم صدای اون شب‌ها تو گوشمه.', 'ep09_3', { emotion: 'neutral' })
    .text('ep09_3', 'YOUSEF', 'من که هنوز با اسکیت دور میدان می‌چرخم! فقط این بار بچه‌ها دنبالم می‌دون و می‌خندن.', 'ep09_4', { emotion: 'happy' })
    .choice(
      'ep09_4',
      'SARA',
      'کدام خاطره از این ۲۰۰ شب را همیشه در صفحه اول دفترت نگه می‌داری؟',
      [
        {
          id: 'ep09_c_first_night',
          text: 'شب اول، وقتی با دست‌های لرزان از خانه بیرون آمدیم',
          nextNode: 'ep09_5a',
          priority: 2,
          patternTag: 'peaceful',
          effects: [{ type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 10 } }],
        },
        {
          id: 'ep09_c_night_200',
          text: 'شب دویستم، وقتی هزاران دست یک پرچم را بالا بردند',
          nextNode: 'ep09_5b',
          priority: 3,
          patternTag: 'social',
          effects: [{ type: 'ChangeMorale', params: { delta: 8 } }],
        },
      ],
      { emotion: 'happy' }
    )
    .text('ep09_5a', 'SARA', 'همه چیز از یک قدم کوچک در تاریکی شروع شد.', 'ep09_end', { emotion: 'happy' })
    .text('ep09_5b', 'HAJREZA', 'اون شب ثابت شد که هیچ طوفانی حریف هم‌دلی مردم نمی‌شه.', 'ep09_end', { emotion: 'happy' })
    .end(
      'ep09_end',
      'NARRATOR',
      'خاطره‌ها در ژورنال ثبت شدند تا هیچ نسلی فراموش نکند.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'دیدار دوباره تمام شش همراه در میدان آرام پس از پایان جنگ.',
            characterId: 'FATEMEH',
            memoryImportance: 4,
            memoryTags: ['خاطره‌ها', 'دیدار', 'اپیزود۹'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep10_tomorrow' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_09: EpisodeData = {
  number: 9,
  act: 2,
  actTitle: 'پرده دوم',
  title: 'خاطره‌ها',
  summary: 'بازگشت به زندگی عادی، مرور خاطرات شب‌ها و دیدار مجدد شخصیت‌ها.',
  estimatedMinutes: 40,
  openingTreeId: 'ep09_memories',
  teaserNext: 'در اپیزود بعد: آینده، نسل بعد و پرچمی که همچنان بالاست.',
  trees: [buildEpisode09Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard', 'ring_road'],
};
