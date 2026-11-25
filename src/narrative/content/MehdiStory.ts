import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * خط داستانی مهدی آتش‌نشان (۱۰ دیالوگ اصلی، صحنه‌های نجات و کشمکش بین وظیفه و حضور)
 */
export function buildMehdiStoryTrees(): TreeConfig[] {
  const tree = new DialogueWriter(
    'story_mehdi_main',
    'در دل دود و آتش — داستان مهدی',
    'کشمکش درونی مهدی بین شیفت‌های بی‌پایان امداد و ایستادن در کنار مردم میدان.',
    3,
    1
  )
    .addTags('مهدی', 'شخصیت', 'آتش‌نشان')
    .text('mh_1', 'MEHDI', 'سه روزه پوتینام رو در نیاوردم. هر بار آژیر می‌کشه، فکر می‌کنم نکنه این دفعه دیر برسم.', 'mh_2', { emotion: 'sad' })
    .text('mh_2', 'MEHDI', 'بعضی وقتا از خودم می‌پرسم باید توی ایستگاه آماده باشم یا بیام اینجا کنار مردم و پرچم؟', 'mh_3', { emotion: 'neutral' })
    .choice('mh_3', 'MEHDI', 'چه پاسخی به کشمکش مهدی می‌دهی؟', [
      {
        id: 'mh_c1_both',
        text: 'هر دو یک وظیفه‌اند: نجات جان مردم و زنده نگه داشتن روحشان',
        nextNode: 'mh_4',
        priority: 3,
        patternTag: 'heroic',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'MEHDI', delta: 14 } },
          { type: 'ChangeMorale', params: { delta: 7 } },
        ],
      },
      {
        id: 'mh_c1_rest',
        text: 'تو هم انسانی مهدی؛ ده دقیقه کنار میدان نفس بکش تا توان ادامه داشته باشی',
        nextNode: 'mh_5',
        priority: 2,
        patternTag: 'peaceful',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'MEHDI', delta: 12 } }],
      },
    ])
    .text('mh_4', 'MEHDI', 'راست می‌گی... وقتی آدم می‌بینه این همه دل با هم بیدارن، خستگی از تنش در می‌ره.', 'mh_6', { emotion: 'happy' })
    .text('mh_5', 'MEHDI', 'چای فاطمه واقعاً معجزه می‌کنه. ممنون که حواست به ما هست.', 'mh_6', { emotion: 'happy' })
    .text('mh_6', 'MEHDI', 'دیشب بچه پنج‌ساله‌ای رو از زیر تیرآهن درآوردیم؛ اولین چیزی که پرسید این بود: پرچم سر کوچه سالمه؟', 'mh_7', { emotion: 'surprised' })
    .text('mh_7', 'MEHDI', 'اون لحظه فهمیدم شماها اینجا دارید کاری می‌کنید که هیچ آتیشی حریفش نمی‌شه.', 'mh_8', { emotion: 'happy' })
    .text('mh_8', 'MEHDI', 'این چراغ‌قوه اضطراری اضافه رو نگه دار؛ توی کوچه‌های تاریک به دردت می‌خوره.', 'mh_9', {
      emotion: 'neutral',
      effects: [{ type: 'GiveItem', params: { itemId: 'mehdi_torch', itemName: 'چراغ‌قوه امداد مهدی', itemType: 'flashlight' } }],
    })
    .text('mh_9', 'MEHDI', 'هر وقت صدای انفجار نزدیک اومد، مردم رو سمت میدان باز هدایت کن تا تیم ما برسه.', 'mh_10', { emotion: 'neutral' })
    .end(
      'mh_10',
      'MEHDI',
      'بی‌سیم دوباره صدا زد... باید برم، ولی دلم اینجاست کنار شما!',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'گفتگوی صمیمی با مهدی آتش‌نشان و دریافت چراغ‌قوه امداد از او.',
            characterId: 'MEHDI',
            memoryImportance: 4,
            memoryTags: ['مهدی', 'نجات', 'امداد'],
          },
        },
      ],
      'happy'
    )
    .build();

  return [tree];
}
