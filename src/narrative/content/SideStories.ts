import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * داستان‌های فرعی و دیالوگ‌های پنهان برای کشف راز «۲۰۱ شب» و تعمیق فضای شهر شبانه
 */
export function buildSideStoryTrees(): TreeConfig[] {
  const teaStand = new DialogueWriter(
    'side_tea_stand',
    'سماور روشن نیمه‌شب',
    'داستان فرعی چایخانه کوچک کنار میدان که در تمام ۲۰۰ شب خاموش نشد.',
    2,
    1
  )
    .setMainStory(false)
    .addTags('فرعی', 'چایخانه', 'امید')
    .text('st_1', 'HAJREZA', 'قهوه‌چی پیر کلید مغازه‌ش رو داد دست مردم و گفت: تا جنگ تموم نشده، چای اینجا صلواتیه.', 'st_2', { emotion: 'happy' })
    .choice('st_2', 'HAJREZA', 'استکان چای داغ را برمی‌داری. به سلامتی چه چیزی می‌نوشی؟', [
      {
        id: 'st_c_city',
        text: 'به سلامتی بیداری مردم و روشن ماندن چراغ‌های شهر',
        nextNode: 'st_3',
        priority: 2,
        patternTag: 'social',
        effects: [{ type: 'ChangeMorale', params: { delta: 4 } }],
      },
      {
        id: 'st_c_secret',
        text: 'به سلامتی شب دویست‌ویکم، شبی که دیگر هیچ ترسی نیست',
        nextNode: 'st_3',
        priority: 3,
        patternTag: 'heroic',
        effects: [
          { type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 10 } },
          { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 6 } },
        ],
      },
    ])
    .end(
      'st_3',
      'HAJREZA',
      'نوش جان! یک استکان چای داغ توی سرمای شب اندازه صد تا سخنرانی انرژی می‌ده.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'نوشیدن چای داغ نیمه‌شب در ایستگاه صلواتی کنار میدان مرکزی.',
            characterId: 'HAJREZA',
            memoryImportance: 3,
            memoryTags: ['فرعی', 'چایخانه'],
          },
        },
      ],
      'happy'
    )
    .build();

  return [teaStand];
}
