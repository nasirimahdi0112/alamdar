import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۸: «علم بر زمین نمی‌ماند» (پرده دوم)
 * پایان جنگ، میراث ۲۰۰ شب و انتخاب سرنوشت‌ساز پایانی.
 */
function buildEpisode08Tree() {
  return new DialogueWriter(
    'ep08_banner_stands',
    'علم بر زمین نمی‌ماند',
    'اعلام پایان جنگ، جمع‌بندی میراث شب‌ها و تصمیم نهایی درباره سرنوشت پرچم.',
    8,
    2
  )
    .addTags('اصلی', 'پایان_جنگ', 'انتخاب_نهایی')
    .text(
      'ep08_1',
      'NARRATOR',
      'سپیده‌دم که زد، صدای آژیر برای همیشه خاموش شد. شهر نفسی عمیق کشید.',
      'ep08_2'
    )
    .choice(
      'ep08_2',
      'HAJREZA',
      'حالا که جنگ تمام شده، میراث این ۲۰۰ شب و این پرچم چه باید باشد؟',
      [
        {
          id: 'ep08_c_monument',
          text: 'پرچم را برای همیشه بر فراز میدان مرکزی برافراشته نگه داریم',
          nextNode: 'ep08_3a',
          priority: 3,
          patternTag: 'heroic',
          effects: [
            { type: 'SetFlag', params: { flag: 'پرچم_حفظ_شده', flagValue: true } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 20 } },
          ],
        },
        {
          id: 'ep08_c_school',
          text: 'آن را به مدرسه فاطمه بسپاریم تا به دست نسل تازه بماند',
          nextNode: 'ep08_3b',
          priority: 2,
          patternTag: 'peaceful',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 14 } },
            { type: 'ChangeEnding', params: { endingId: 'ending_b', delta: 20 } },
          ],
        },
        {
          id: 'ep08_c_second_flag',
          text: 'پرچم دوم را کنارش برافرازیم؛ به یاد شب دویست‌ویکم',
          nextNode: 'ep08_3c',
          priority: 4,
          isHidden: true,
          tooltip: 'مسیر پایان مخفی «۲۰۱ شب»',
          conditions: [{ type: 'HasFlag', params: { flag: 'راز_شب_دویست_و_یکم', expected: true } }],
          effects: [
            { type: 'SetFlag', params: { flag: 'پرچم_دوم_حاجرضا', flagValue: true } },
            { type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 35 } },
          ],
        },
      ],
      { emotion: 'happy' }
    )
    .text('ep08_3a', 'HAJREZA', 'هر کس از این میدان رد بشه، یادش می‌افته این خاک با دست خالی و دل پر ایستاد.', 'ep08_end', { emotion: 'happy' })
    .text('ep08_3b', 'FATEMEH', 'بچه‌ها قصه تک‌تک این شب‌ها رو خواهند نوشت و برای آینده تعریف می‌کنند.', 'ep08_end', { emotion: 'happy' })
    .text('ep08_3c', 'SARA', 'دویست شب تمام شد، ولی امید ما یک شب هم بیشتر دوام آورد... دویست‌ویک شب.', 'ep08_end', { emotion: 'happy' })
    .end(
      'ep08_end',
      'NARRATOR',
      'انتخاب نهایی در تاریخ این شهر ثبت شد.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'سپیده‌دم پایان جنگ؛ تصمیم نهایی درباره میراث پرچم دویست شب.',
            characterId: 'HAJREZA',
            memoryImportance: 5,
            memoryTags: ['پایان_جنگ', 'میراث', 'اپیزود۸'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep09_memories' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_08: EpisodeData = {
  number: 8,
  act: 2,
  actTitle: 'پرده دوم',
  title: 'علم بر زمین نمی‌ماند',
  summary: 'پایان جنگ، میراث ۲۰۰ شب و انتخاب نهایی بازیکن.',
  estimatedMinutes: 50,
  openingTreeId: 'ep08_banner_stands',
  teaserNext: 'در اپیزود بعد: بازگشت به زندگی عادی و دیدار مجدد همراهان.',
  trees: [buildEpisode08Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard', 'ring_road'],
};
