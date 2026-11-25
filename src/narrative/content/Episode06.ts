import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۶: «سقوط و برخاستن» (پرده دوم)
 * بحران روحیه، خستگی شب‌های طولانی، و گفتگوی عمیق با دکتر نوری برای عبور از لحظه ناامیدی.
 */
function buildEpisode06Tree() {
  return new DialogueWriter(
    'ep06_fall_rise',
    'سقوط و برخاستن',
    'بحران روحیه پس از هفته‌ها بی‌خوابی؛ دکتر نوری و شهر در برابر لحظه ناامیدی.',
    6,
    2
  )
    .addTags('اصلی', 'دکتر_نوری', 'بحران_روحیه')
    .event(
      'ep06_1',
      'خبر تلخی از جبهه جنوبی در میان مردم می‌پیچد. سکوتی سنگین روی میدان می‌نشیند.',
      'ep06_2',
      [
        { type: 'TriggerEvent', params: { eventName: 'NEWS_BAD' } },
        { type: 'ChangeMorale', params: { delta: -12 } },
      ]
    )
    .text(
      'ep06_2',
      'DRNOURI',
      'خستگی طبیعی است. هیچ ملتی از سنگ نیست. اما ببینید چرا هنوز چراغ‌های این میدان روشن مانده...',
      'ep06_3',
      { emotion: 'sad' }
    )
    .choice(
      'ep06_3',
      'DRNOURI',
      'مردم خسته و دلسرد به تو چشم دوخته‌اند. چه واکنشی نشان می‌دهی؟',
      [
        {
          id: 'ep06_c_speak_hope',
          text: 'در میان جمعیت بایست و از شب اول و مسیر طی‌شده یاد کن',
          nextNode: 'ep06_4a',
          priority: 3,
          patternTag: 'heroic',
          effects: [
            { type: 'ChangeMorale', params: { delta: 18 } },
            { type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 12 } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 10 } },
          ],
        },
        {
          id: 'ep06_c_listen_quiet',
          text: 'کنار مردم بنشین و بی‌صدا در غمشان شریک شو',
          nextNode: 'ep06_4b',
          priority: 2,
          patternTag: 'peaceful',
          effects: [
            { type: 'ChangeMorale', params: { delta: 12 } },
            { type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 15 } },
            { type: 'SetFlag', params: { flag: 'گفتگوی_مخفی_نوری', flagValue: true } },
            { type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 15 } },
          ],
        },
        {
          id: 'ep06_c_doubt',
          text: 'اعتراف کن که خودت هم از ادامه این شب‌ها می‌ترسی',
          nextNode: 'ep06_4c',
          priority: 1,
          patternTag: 'cautious',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 10 } },
            { type: 'ChangeEnding', params: { endingId: 'ending_b', delta: 8 } },
          ],
        },
      ],
      { emotion: 'sad' }
    )
    .text('ep06_4a', 'DRNOURI', 'ببین... یک کلمه صادقانه کافی بود تا سرها دوباره بالا بیاید.', 'ep06_end', { emotion: 'happy' })
    .text('ep06_4b', 'DRNOURI', 'همدلی در سکوت، عمیق‌ترین درمان است. تو راز زنده ماندن این جمع را فهمیده‌ای.', 'ep06_end', { emotion: 'happy' })
    .text('ep06_4c', 'DRNOURI', 'ترسیدن نشانه ضعف نیست؛ ایستادن با وجود ترس، معنای واقعی شجاعت است.', 'ep06_end', { emotion: 'neutral' })
    .end(
      'ep06_end',
      'NARRATOR',
      'از دل تاریک‌ترین شب، دوباره آوای آرام همبستگی برخاست.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'عبور از شب ناامیدی کنار دکتر نوری؛ زمانی که شهر دوباره روی پای خود ایستاد.',
            characterId: 'DRNOURI',
            memoryImportance: 5,
            memoryTags: ['دکتر_نوری', 'روحیه', 'اپیزود۶'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep07_night_200' } },
      ],
      'neutral'
    )
    .build();
}

export const EPISODE_06: EpisodeData = {
  number: 6,
  act: 2,
  actTitle: 'پرده دوم',
  title: 'سقوط و برخاستن',
  summary: 'بحران روحیه و خستگی مردم؛ لحظه ناامیدی و برخاستن دوباره کنار دکتر نوری.',
  estimatedMinutes: 50,
  openingTreeId: 'ep06_fall_rise',
  teaserNext: 'در اپیزود بعد: شب دویستم، اوج حماسه و پرچم پنجاه‌متری در بزرگ‌ترین تجمع.',
  trees: [buildEpisode06Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard', 'ring_road'],
};
