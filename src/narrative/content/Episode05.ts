import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۵: «۴۰۰ شهر» (پرده اول)
 * گسترش تجمعات به سراسر کشور، معرفی یوسف اسکیت‌باز و پیوند شهرها.
 */
function buildEpisode05Tree() {
  return new DialogueWriter(
    'ep05_400_cities',
    '۴۰۰ شهر',
    'گسترش شبانه تجمعات به چهارصد شهر و ورود پرانرژی یوسف با پیام همبستگی.',
    5,
    1
  )
    .addTags('اصلی', 'یوسف', '۴۰۰_شهر')
    .text(
      'ep05_1',
      'YOUSEF',
      'هی رفقا! خبر رسید! از تبریز تا شیراز، از مشهد تا اهواز... چهارصد تا شهر امشب تو خیابونن!',
      'ep05_2',
      { emotion: 'happy' }
    )
    .choice(
      'ep05_2',
      'YOUSEF',
      'یوسف روی اسکیت می‌چرخد و گوشی پر از ویدیوهای زنده شهرها را نشان می‌دهد:',
      [
        {
          id: 'ep05_c_relay',
          text: 'پیام میدان ما را برای شهرهای دیگر ضبط و ارسال کن',
          nextNode: 'ep05_3a',
          priority: 3,
          patternTag: 'social',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'YOUSEF', delta: 14 } },
            { type: 'ChangeMorale', params: { delta: 12 } },
            { type: 'TriggerEvent', params: { eventName: 'NEWS_GOOD' } },
          ],
        },
        {
          id: 'ep05_c_march',
          text: 'همراه یوسف و مردم یک راهپیمایی بزرگ در خیابان اصلی شروع کن',
          nextNode: 'ep05_3b',
          priority: 2,
          patternTag: 'bold',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'YOUSEF', delta: 12 } },
            { type: 'ChangeCrowdBehavior', params: { behavior: 'MARCH' } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 8 } },
          ],
        },
      ],
      { emotion: 'happy' }
    )
    .text('ep05_3a', 'YOUSEF', 'فقط چند ثانیه طول کشید؛ جواب از رشت و کرمان اومد! ما دیگه تنها نیستیم!', 'ep05_end', { emotion: 'happy' })
    .text('ep05_3b', 'YOUSEF', 'بزن بریم! من جلو با اسکیت راه رو باز می‌کنم، پرچم رو بالا بگیر!', 'ep05_end', { emotion: 'happy' })
    .end(
      'ep05_end',
      'NARRATOR',
      'در پایان پرده اول، شهر دیگر تنها یک میدان نبود؛ تپش قلب یک سرزمین بود.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'شب پیوند ۴۰۰ شهر همراه یوسف؛ احساس کردیم سراسر ایران هم‌نفس ماست.',
            characterId: 'YOUSEF',
            memoryImportance: 5,
            memoryTags: ['یوسف', '۴۰۰_شهر', 'اپیزود۵'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep06_fall_rise' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_05: EpisodeData = {
  number: 5,
  act: 1,
  actTitle: 'پرده اول',
  title: '۴۰۰ شهر',
  summary: 'گسترش تجمعات به چهارصد شهر کشور، معرفی یوسف اسکیت‌باز و اتصال شبانه شهرها.',
  estimatedMinutes: 50,
  openingTreeId: 'ep05_400_cities',
  teaserNext: 'در پرده دوم: خستگی و آزمون سخت روحیه مردم فرا می‌رسد.',
  trees: [buildEpisode05Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard', 'ring_road'],
};
