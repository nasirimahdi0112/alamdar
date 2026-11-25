import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * خط داستانی اختصاصی سارا (۱۵ دیالوگ اصلی، ۵ انتخاب کلیدی و پایان‌بندی اختصاصی)
 */
export function buildSaraStoryTrees(): TreeConfig[] {
  const mainArc = new DialogueWriter(
    'story_sara_main',
    'دفترچه شب‌های سارا',
    'خط داستانی کامل سارا؛ از دختر ۱۷ ساله شب امتحان تا علم‌دار میدان مرکزی.',
    1,
    1
  )
    .addTags('سارا', 'شخصیت', 'اصلی')
    .text('sara_1', 'SARA', 'دفتر ریاضیم هنوز روی میز اتاقمه. وسط صفحه‌های معادله، اسم همسایه‌هایی رو نوشتم که امشب شناختم.', 'sara_2', { emotion: 'neutral' })
    .choice('sara_2', 'SARA', 'به نظرت نوشتن این خاطره‌ها توی همچین شبی فایده‌ای داره؟', [
      {
        id: 'sara_c1_keep',
        text: 'حتماً بنویس؛ تاریخ واقعی رو همین دفترچه‌ها نگه می‌دارن',
        nextNode: 'sara_3',
        priority: 3,
        patternTag: 'peaceful',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 10 } },
          { type: 'SetFlag', params: { flag: 'دفتر_سارا_کامل', flagValue: true } },
        ],
      },
      {
        id: 'sara_c1_act',
        text: 'الان وقت عمل در میدانه، بعداً با هم می‌نویسیم',
        nextNode: 'sara_4',
        priority: 2,
        patternTag: 'bold',
        effects: [{ type: 'ChangeMorale', params: { delta: 5 } }],
      },
    ])
    .text('sara_3', 'SARA', 'خوشحالم که درکم می‌کنی. هر اسم توی این دفتر یعنی یک دل که هنوز می‌تپه.', 'sara_5', { emotion: 'happy' })
    .text('sara_4', 'SARA', 'حق داری؛ اول باید کنار مردم باشیم. قلم رو می‌ذارم توی جیبم برای بعد.', 'sara_5', { emotion: 'neutral' })
    .text('sara_5', 'SARA', 'از وقتی پرچم رو دیدم، یه حس عجیب دارم؛ انگار دیگه اون دختر ترسیده یک ساعت پیش نیستم.', 'sara_6', { emotion: 'happy' })
    .choice('sara_6', 'SARA', 'اگه مادرم زنگ بزنه و بگه همین الان برگرد خونه، چی بگم؟', [
      {
        id: 'sara_c2_reassure',
        text: 'با آرامش قانعش کن که اینجا کنار همسایه‌ها امن و همراهی',
        nextNode: 'sara_7',
        priority: 3,
        patternTag: 'peaceful',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 8 } }],
      },
      {
        id: 'sara_c2_invite',
        text: 'دعوتش کن خودش هم بیاد میدان و کنار مردم بایسته',
        nextNode: 'sara_8',
        priority: 2,
        patternTag: 'social',
        effects: [
          { type: 'ChangeMorale', params: { delta: 6 } },
          { type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 6 } },
        ],
      },
    ])
    .text('sara_7', 'SARA', 'درست می‌گی. اگه صدام آروم باشه، دل مامان هم قرص می‌شه.', 'sara_9', { emotion: 'happy' })
    .text('sara_8', 'SARA', 'فکرش رو بکن! مامان با فلاکس چای بیاد وسط میدان... حتماً فاطمه هم خوشحال می‌شه.', 'sara_9', { emotion: 'happy' })
    .text('sara_9', 'SARA', 'حاج‌رضا گفت دست‌های جوون‌تر باید این علم رو ببرن جلو. تو هم با من می‌مونی؟', 'sara_10', { emotion: 'surprised' })
    .choice('sara_10', 'SARA', 'چطور به سارا اطمینان می‌دهی؟', [
      {
        id: 'sara_c3_promise',
        text: 'تا شب دویستم و تا آخر راه کنار تو و این پرچم می‌مانم',
        nextNode: 'sara_11',
        priority: 3,
        patternTag: 'heroic',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 14 } },
          { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 6 } },
        ],
      },
      {
        id: 'sara_c3_careful',
        text: 'تا وقتی احتیاط کنیم و مراقب هم باشیم، از پسش برمی‌آییم',
        nextNode: 'sara_11',
        priority: 2,
        patternTag: 'cautious',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 8 } }],
      },
    ])
    .text('sara_11', 'SARA', 'می‌دونی... یه شبایی باد انقدر تند می‌شه که آدم فکر می‌کنه نور چراغا خاموش می‌شه.', 'sara_12', { emotion: 'sad' })
    .choice('sara_12', 'SARA', 'وقتی دلتنگی و خستگی سراغت می‌آد چطور دووم میاری؟', [
      {
        id: 'sara_c4_chant',
        text: 'به صدای هم‌نفس مردم و شعار میدان گوش می‌دهم',
        nextNode: 'sara_13',
        priority: 3,
        patternTag: 'social',
        effects: [{ type: 'ChangeCrowdBehavior', params: { behavior: 'CHANT' } }],
      },
      {
        id: 'sara_c4_stars',
        text: 'به آسمان نگاه می‌کنم و فردای روشن بعد از این شب‌ها را تصور می‌کنم',
        nextNode: 'sara_13',
        priority: 2,
        patternTag: 'peaceful',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 7 } }],
      },
    ])
    .text('sara_13', 'SARA', 'حس می‌کنم با هر شب، همه ما چند سال بزرگ‌تر و محکم‌تر شدیم.', 'sara_14', { emotion: 'neutral' })
    .choice('sara_14', 'SARA', 'برای آخرین صفحه این دفترچه، چه جمله‌ای برای آینده بنویسم؟', [
      {
        id: 'sara_c5_legacy',
        text: '«ما نترسیدیم و علم را بر زمین نگذاشتیم.»',
        nextNode: 'sara_15',
        priority: 3,
        patternTag: 'heroic',
        effects: [
          { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 8 } },
          {
            type: 'AddMemory',
            params: {
              memoryDescription: 'عهد پایانی با سارا در دفترچه خاطراتش: علم هرگز بر زمین نمی‌ماند.',
              characterId: 'SARA',
              memoryImportance: 5,
              memoryTags: ['سارا', 'دفترچه', 'عهد'],
            },
          },
        ],
      },
      {
        id: 'sara_c5_201',
        text: '«و اگر تاریخ دوباره صدا زد، برای شب دویست‌ویکم هم آماده‌ایم.»',
        nextNode: 'sara_15',
        priority: 4,
        isHidden: true,
        conditions: [{ type: 'RelationshipLevel', params: { characterId: 'SARA', operator: '>=', value: 55 } }],
        effects: [
          { type: 'SetFlag', params: { flag: 'راز_شب_دویست_و_یکم', flagValue: true } },
          { type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 20 } },
        ],
      },
    ])
    .end('sara_15', 'SARA', 'ممنونم که توی تمام این شب‌ها کنارم بودی. این داستان هیچ‌وقت از یادم نمی‌ره.', [], 'happy')
    .build();

  return [mainArc];
}
