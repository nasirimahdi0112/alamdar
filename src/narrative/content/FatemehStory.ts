import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * خط داستانی فاطمه معلم (۱۰ دیالوگ اصلی، کلاس درس در خیابان و مدیریت محله)
 */
export function buildFatemehStoryTrees(): TreeConfig[] {
  const tree = new DialogueWriter(
    'story_fatemeh_main',
    'کلاس درس زیر چراغ خیابان — داستان فاطمه',
    'فاطمه مدرسه را به پیاده‌رو آورده و با مهر و نظم، آرامش محله را زنده نگه می‌دارد.',
    4,
    1
  )
    .addTags('فاطمه', 'شخصیت', 'معلم')
    .text('ft_1', 'FATEMEH', 'مدرسه که تعطیل شد، دیدم بچه‌ها توی خونه از ترس خوابشون نمی‌بره. تخته و گچ رو آوردم همین‌جا.', 'ft_2', { emotion: 'happy' })
    .text('ft_2', 'FATEMEH', 'بهشون گفتم امشب مشق‌مون نقاشی آسمان پرستاره و نوشتن نام شهرهای ایرانه.', 'ft_3', { emotion: 'happy' })
    .choice('ft_3', 'FATEMEH', 'بچه‌ها می‌پرسند چرا بزرگ‌ترها هر شب در خیابان جمع می‌شوند. چه جوابی بدهیم؟', [
      {
        id: 'ft_c1_protect',
        text: 'بگو آمده‌ایم تا چراغ خانه و آینده شما روشن بماند',
        nextNode: 'ft_4',
        priority: 3,
        patternTag: 'peaceful',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 14 } },
          { type: 'ChangeMorale', params: { delta: 8 } },
        ],
      },
      {
        id: 'ft_c1_story',
        text: 'برایشان قصه همبستگی محله‌ها را تعریف کن تا ترسشان به غرور تبدیل شود',
        nextNode: 'ft_5',
        priority: 2,
        patternTag: 'social',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 12 } }],
      },
    ])
    .text('ft_4', 'FATEMEH', 'چه جمله قشنگی... وقتی کودک احساس امنیت کند، کل محله آرام می‌گیرد.', 'ft_6', { emotion: 'happy' })
    .text('ft_5', 'FATEMEH', 'ببین چطور چشم‌هاشون برق زد! قصه امید از هر دارویی قوی‌تره.', 'ft_6', { emotion: 'happy' })
    .text('ft_6', 'FATEMEH', 'لیست سالمندان کوچه پشتی رو آماده کردم؛ هر شب به نوبت براشون آب و نان و دارو می‌بریم.', 'ft_7', { emotion: 'neutral' })
    .text('ft_7', 'FATEMEH', 'جنگ فقط با سلاح نیست؛ با حفظ مهربانی و نظم محله هم می‌شه ایستاد.', 'ft_8', { emotion: 'neutral' })
    .text('ft_8', 'FATEMEH', 'سارا شاگرد اول مدرسه ما بود. حالا شده معلم شجاعت برای همه ما.', 'ft_9', { emotion: 'happy' })
    .text('ft_9', 'FATEMEH', 'هر وقت جمعیت خسته شد، خبرم کن تا با چای و سرود بچه‌ها روحیه‌شون رو برگردونیم.', 'ft_10', { emotion: 'happy' })
    .end(
      'ft_10',
      'FATEMEH',
      'کلاس شبانه ما تا سپیده‌دم باز است. مراقب خودت و پرچم باش.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'حضور در کلاس درس شبانه فاطمه در پیاده‌رو و سازماندهی کمک به همسایه‌ها.',
            characterId: 'FATEMEH',
            memoryImportance: 4,
            memoryTags: ['فاطمه', 'کلاس_درس', 'محله'],
          },
        },
      ],
      'happy'
    )
    .build();

  return [tree];
}
