import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۴: «باران و پرچم» (پرده اول)
 * بارش باران، چالش نگه داشتن پرچم خیس و سنگین در باد، و معرفی فاطمه معلم.
 */
function buildEpisode04Tree() {
  return new DialogueWriter(
    'ep04_rain_flag',
    'باران و پرچم',
    'باران سنگین شبانه، حفاظت از پرچم در باد و آشنایی با فاطمه معلم محله.',
    4,
    1
  )
    .addTags('اصلی', 'فاطمه', 'باران', 'پرچم')
    .event(
      'ep04_1',
      'ابرهای تیره می‌بارند. باران تند پاییزی آسفالت را آینه‌ای می‌کند و پارچه پرچم سنگین‌تر می‌شود.',
      'ep04_2',
      [{ type: 'TriggerEvent', params: { eventName: 'RAIN_START' } }]
    )
    .text(
      'ep04_2',
      'FATEMEH',
      'بچه‌ها چادر پلاستیکی‌ها رو بیارید! چای داغ دم کشیده. هیچ‌کس زیر این بارون نباید بلرزه.',
      'ep04_3',
      { emotion: 'happy' }
    )
    .choice(
      'ep04_3',
      'FATEMEH',
      'پرچم زیر باران سنگین شده و چند کودک کنار میدان خیس شده‌اند. چه می‌کنی؟',
      [
        {
          id: 'ep04_c_hold_rain',
          text: 'با تمام توان میله پرچم را در دل باران استوار نگه دار',
          nextNode: 'ep04_4a',
          priority: 3,
          patternTag: 'heroic',
          effects: [
            { type: 'ChangeMorale', params: { delta: 10 } },
            { type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 9 } },
            { type: 'SetFlag', params: { flag: 'پرچم_در_باران_استوار', flagValue: true } },
          ],
        },
        {
          id: 'ep04_c_help_kids',
          text: 'به فاطمه کمک کن تا سرپناه و چای داغ برای بچه‌ها آماده شود',
          nextNode: 'ep04_4b',
          priority: 2,
          patternTag: 'peaceful',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 15 } },
            { type: 'ChangeMorale', params: { delta: 7 } },
            { type: 'GiveItem', params: { itemId: 'umbrella_fatemeh', itemName: 'چتر فاطمه', itemType: 'umbrella' } },
          ],
        },
      ],
      { emotion: 'neutral' }
    )
    .text('ep04_4a', 'FATEMEH', 'نگاه کن بچه‌ها چطور چشم دوختن به پرچم! این تصویر تا آخر عمر یادشون می‌مونه.', 'ep04_end', { emotion: 'happy' })
    .text('ep04_4b', 'FATEMEH', 'مهربونی تو همون چیزیه که این محله رو زنده نگه داشته. این چتر رو نگه دار.', 'ep04_end', { emotion: 'happy' })
    .end(
      'ep04_end',
      'NARRATOR',
      'باران می‌بارید، اما در میدان مرکزی کسی عقب ننشست. بوی خاک باران‌خورده و چای دارچین با صدای سرود آمیخت.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'شب بارانی با فاطمه؛ استواری پرچم زیر رگبار و پخش چای داغ بین همسایه‌ها.',
            characterId: 'FATEMEH',
            memoryImportance: 4,
            memoryTags: ['فاطمه', 'باران', 'اپیزود۴'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep05_400_cities' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_04: EpisodeData = {
  number: 4,
  act: 1,
  actTitle: 'پرده اول',
  title: 'باران و پرچم',
  summary: 'شروع باران شبانه، چالش نگه داشتن پرچم زیر رگبار و معرفی فاطمه معلم محله.',
  estimatedMinutes: 45,
  openingTreeId: 'ep04_rain_flag',
  teaserNext: 'در اپیزود بعد: یوسف با اسکیت و خبر بیداری ۴۰۰ شهر وارد میدان می‌شود.',
  trees: [buildEpisode04Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard'],
};
