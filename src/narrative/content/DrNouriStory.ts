import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * خط داستانی دکتر نوری (۱۲ دیالوگ اصلی، تحلیل روحی جامعه و مونولوگ‌های نیمه‌شب)
 */
export function buildDrNouriStoryTrees(): TreeConfig[] {
  const tree = new DialogueWriter(
    'story_drnouri_main',
    'یادداشت‌های نیمه‌شب — داستان دکتر نوری',
    'تحلیل روانشناختی جامعه در ۲۰۰ شب، مونولوگ‌های عمیق و کشف معنای جمعی امید.',
    6,
    2
  )
    .addTags('دکتر_نوری', 'شخصیت', 'روانشناسی')
    .text('dn_1', 'DRNOURI', 'سی سال است ذهن انسان را مطالعه می‌کنم، اما هیچ کتابی چنین پدیده‌ای را توصیف نکرده بود.', 'dn_2', { emotion: 'neutral' })
    .text('dn_2', 'DRNOURI', 'در بحران، معمولاً انسان‌ها به انزوا پناه می‌برند. اما اینجا، ترس مردم را به سمت یکدیگر هل داده است.', 'dn_3', { emotion: 'surprised' })
    .text('dn_3', 'DRNOURI', 'به پرچم وسط میدان نگاه کن. از نظر روانی، آن پارچه دیگر فقط نماد نیست؛ لنگر ثبات ذهن جمعی است.', 'dn_4', { emotion: 'neutral' })
    .choice('dn_4', 'DRNOURI', 'به نظر تو مهم‌ترین نیرویی که مردم را هر شب بیدار نگه می‌دارد چیست؟', [
      {
        id: 'dn_c1_belonging',
        text: 'احساس تعلق و اینکه هیچ‌کس در تاریکی تنها رها نمی‌شود',
        nextNode: 'dn_5',
        priority: 3,
        patternTag: 'social',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 14 } },
          { type: 'SetFlag', params: { flag: 'گفتگوی_مخفی_نوری', flagValue: true } },
        ],
      },
      {
        id: 'dn_c1_meaning',
        text: 'معنا و هدفی که از ترس شخصی بزرگ‌تر است',
        nextNode: 'dn_6',
        priority: 2,
        patternTag: 'heroic',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 12 } },
          { type: 'ChangeMorale', params: { delta: 6 } },
        ],
      },
    ])
    .text('dn_5', 'DRNOURI', 'دقیقاً. تنهایی، مادر اضطراب است؛ و هم‌نفس شدن در میدان، پادزهر آن.', 'dn_7', { emotion: 'happy' })
    .text('dn_6', 'DRNOURI', 'ویکتور فرانکل هم همین را می‌گفت: آنکه «چرایی» برای ایستادن دارد، هر «چگونه‌ای» را تاب می‌آورد.', 'dn_7', { emotion: 'happy' })
    .text('dn_7', 'DRNOURI', 'من شب‌ها در دفترم می‌نویسم: امشب چند نفر گریستند، چند نفر خندیدند، و چند نفر دست دیگری را گرفتند.', 'dn_8', { emotion: 'neutral' })
    .text('dn_8', 'DRNOURI', 'می‌ترسم وقتی جنگ تمام شود، آدم‌ها دوباره در آپارتمان‌هایشان تنها شوند و این پیوند یادشان برود.', 'dn_9', { emotion: 'sad' })
    .choice('dn_9', 'DRNOURI', 'چگونه به نگرانی دکتر نوری پاسخ می‌دهی؟', [
      {
        id: 'dn_c2_remember',
        text: 'خاطرات این شب‌ها را زنده نگه می‌داریم تا هرگز فراموش نشود',
        nextNode: 'dn_10',
        priority: 3,
        patternTag: 'peaceful',
        effects: [{ type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 15 } }],
      },
      {
        id: 'dn_c2_change',
        text: 'این ۲۰۰ شب ما را برای همیشه تغییر داده؛ دیگر مثل قبل نیستیم',
        nextNode: 'dn_10',
        priority: 2,
        patternTag: 'bold',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 10 } }],
      },
    ])
    .text('dn_10', 'DRNOURI', 'وقتی با تو حرف می‌زنم، خودم هم دوباره به آینده امیدوار می‌شوم.', 'dn_11', { emotion: 'happy' })
    .text('dn_11', 'DRNOURI', 'حواست به نوار روحیه شهر باشد؛ هر وقت دیدی سکوت سنگین شد، زمان یک شعار یا یک حرکت جمعی است.', 'dn_12', { emotion: 'neutral' })
    .end(
      'dn_12',
      'DRNOURI',
      'شب آرام باد. من کنار درختان میدان یادداشت‌هایم را ادامه می‌دهم.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'مونولوگ نیمه‌شب با دکتر نوری درباره روانشناسی همبستگی و معنای ایستادگی.',
            characterId: 'DRNOURI',
            memoryImportance: 5,
            memoryTags: ['دکتر_نوری', 'فلسفه', 'امید'],
          },
        },
      ],
      'neutral'
    )
    .build();

  return [tree];
}
