import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۱۰: «فردا» (پرده دوم)
 * آینده، نسل بعد و پرچمی که همچنان در باد می‌درخشد.
 */
function buildEpisode10Tree() {
  return new DialogueWriter(
    'ep10_tomorrow',
    'فردا',
    'نگاه به آینده، نسل تازه و ایستادگی همیشگی پرچم بر فراز میدان.',
    10,
    2
  )
    .addTags('اصلی', 'فردا', 'آینده')
    .text('ep10_1', 'NARRATOR', 'سال‌ها بعد، کودکی در میدان مرکزی سرش را بالا می‌گیرد و به پرچمی که در باد می‌رقصد نگاه می‌کند.', 'ep10_2')
    .text('ep10_2', 'SARA', 'می‌پرسد: «این پرچم از کی اینجاست؟» لبخند می‌زنم و می‌گویم: «از شب اول... از شبی که هیچ‌کس نخوابید.»', 'ep10_3', { emotion: 'happy' })
    .text('ep10_3', 'DRNOURI', 'تاریخ را نه فقط در کتاب‌ها، بلکه در استواری آدم‌های عادی می‌نویسند.', 'ep10_end', { emotion: 'neutral' })
    .end(
      'ep10_end',
      'NARRATOR',
      'پرچم همچنان بالاست. ۲۰۰ شب حماسه، تنها آغاز فردایی روشن‌تر بود.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'سپاردن روایت ۲۰۰ شب به نسل فردا زیر سایه پرچمی که هنوز در باد می‌درخشد.',
            characterId: 'SARA',
            memoryImportance: 5,
            memoryTags: ['فردا', 'نسل_بعد', 'اپیزود۱۰'],
          },
        },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_10: EpisodeData = {
  number: 10,
  act: 2,
  actTitle: 'پرده دوم',
  title: 'فردا',
  summary: 'آینده، نسل بعد و پرچمی که همچنان در آسمان شهر افراشته است.',
  estimatedMinutes: 35,
  openingTreeId: 'ep10_tomorrow',
  teaserNext: 'حماسه ادامه دارد؛ تمام خاطرات و پایان‌بندی شما در ژورنال ثبت شد.',
  trees: [buildEpisode10Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard', 'ring_road'],
};
