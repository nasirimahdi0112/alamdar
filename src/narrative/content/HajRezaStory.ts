import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * خط داستانی حاج‌رضا (۱۲ دیالوگ اصلی، فلش‌بک به جنگ اول و انتقال پرچم به سارا)
 */
export function buildHajRezaStoryTrees(): TreeConfig[] {
  const tree = new DialogueWriter(
    'story_hajreza_main',
    'امانت چهل‌ساله حاج‌رضا',
    'فلش‌بک به شب‌های جنگ اول، راز پرچم قدیمی و سپاردن امانت به نسل جدید.',
    2,
    1
  )
    .addTags('حاج‌رضا', 'شخصیت', 'جنگ_اول')
    .text('hr_1', 'HAJREZA', 'بیا نزدیک‌تر زیر نور این چراغ... می‌خوام یه چیز قدیمی بهت نشون بدم.', 'hr_2', { emotion: 'neutral' })
    .text('hr_2', 'HAJREZA', 'این تکه پارچه سوزن‌دوزی‌شده یادگار چهل سال پیشه؛ شبی که توی خرمشهر زیر بارون نگهش داشتیم.', 'hr_3', { emotion: 'sad' })
    .text('hr_3', 'HAJREZA', 'اون موقع هم همه می‌گفتن تاریکی خیلی بلنده. اما صبح که شد، پرچم هنوز سر جاش بود.', 'hr_4', { emotion: 'neutral' })
    .choice('hr_4', 'HAJREZA', 'تو که الان وسط این میدانی، چی باعث می‌شه پات نلرزه؟', [
      {
        id: 'hr_c1_people',
        text: 'دیدن مردم و همسایه‌هایی که کنار هم ایستاده‌اند',
        nextNode: 'hr_5',
        priority: 3,
        patternTag: 'social',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 12 } }],
      },
      {
        id: 'hr_c1_memory',
        text: 'یاد کسانی که پیش از ما این پرچم را بالا نگه داشتند',
        nextNode: 'hr_6',
        priority: 2,
        patternTag: 'heroic',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 15 } },
          { type: 'ChangeMorale', params: { delta: 7 } },
        ],
      },
    ])
    .text('hr_5', 'HAJREZA', 'دقیقاً همین‌طوره! قدرت یک علم به میله چوبیش نیست، به دست‌هایی‌یه که دورش حلقه می‌زنن.', 'hr_7', { emotion: 'happy' })
    .text('hr_6', 'HAJREZA', 'اشک توی چشمم آوردی فرزندم... هیچ نسلی از ریشه‌ش جدا نمی‌مونه.', 'hr_7', { emotion: 'happy' })
    .text('hr_7', 'HAJREZA', 'زانوهام دیگه مثل قدیم یاری نمی‌کنه. اما وقتی سارا رو دیدم که با شجاعت اومد جلو، خیالم راحت شد.', 'hr_8', { emotion: 'neutral' })
    .text('hr_8', 'HAJREZA', 'به سارا بگو هر وقت باد سنگین شد، میله رو کمی رو به باد کج کنه؛ درست مثل بادبان کشتی.', 'hr_9', { emotion: 'happy' })
    .text('hr_9', 'HAJREZA', 'من یه پرچم دوم هم توی صندوق خونه نگه داشتم، برای روزی که یک میدان دیگه نیاز به امید داشته باشه.', 'hr_10', { emotion: 'neutral' })
    .choice('hr_10', 'HAJREZA', 'آیا حاضری امانت‌دار پرچم دوم هم باشی؟', [
      {
        id: 'hr_c2_accept',
        text: 'با افتخار؛ نخواهم گذاشت هیچ میدانی بی‌چراغ بماند',
        nextNode: 'hr_11',
        priority: 3,
        patternTag: 'heroic',
        effects: [
          { type: 'SetFlag', params: { flag: 'پرچم_دوم_حاجرضا', flagValue: true } },
          { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 14 } },
          { type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 20 } },
        ],
      },
      {
        id: 'hr_c2_share',
        text: 'آن را همراه سارا و جوانان محله حفظ می‌کنیم',
        nextNode: 'hr_11',
        priority: 2,
        patternTag: 'social',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 8 } }],
      },
    ])
    .text('hr_11', 'HAJREZA', 'خدا قوت... دستت رو بذار روی شونه‌م، صدای شعار مردم رو گوش کن.', 'hr_12', { emotion: 'happy' })
    .end(
      'hr_12',
      'HAJREZA',
      'علم رو سپردم دست شما. حالا می‌تونم با لبخند تا سپیده‌دم این میدان رو تماشا کنم.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'شنیدن خاطره جنگ اول از حاج‌رضا و پذیرش امانت پرچم از دستان او.',
            characterId: 'HAJREZA',
            memoryImportance: 5,
            memoryTags: ['حاج‌رضا', 'جنگ_اول', 'امانت'],
          },
        },
      ],
      'happy'
    )
    .build();

  return [tree];
}
