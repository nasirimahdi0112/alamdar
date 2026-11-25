import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * خط داستانی یوسف اسکیت‌باز (۸ دیالوگ اصلی، اسکیت با پرچم و انرژی جوانی)
 */
export function buildYousefStoryTrees(): TreeConfig[] {
  const tree = new DialogueWriter(
    'story_yousef_main',
    'چرخ‌های امید در بلوار — داستان یوسف',
    'انرژی جوانی یوسف، اسکیت با پرچم در خیابان‌های شب و پیام‌رسانی بین محله‌ها.',
    5,
    1
  )
    .addTags('یوسف', 'شخصیت', 'اسکیت')
    .text('ys_1', 'YOUSEF', 'تا چرخ‌های اسکیتم می‌چرخه، خبرهای خوب از شرق تا غرب شهر می‌رسه!', 'ys_2', { emotion: 'happy' })
    .text('ys_2', 'YOUSEF', 'دیشب وسط بلوار با پرچم سر خوردم؛ باد که افتاد توش، حس کردم دارم پرواز می‌کنم!', 'ys_3', { emotion: 'happy' })
    .choice('ys_3', 'YOUSEF', 'یوسف پیشنهاد می‌دهد پیام محله شمالی را به میدان برساند. نظرت چیست؟', [
      {
        id: 'ys_c1_race',
        text: 'حتماً برو و جوانان محله شمالی را هم به میدان دعوت کن!',
        nextNode: 'ys_4',
        priority: 3,
        patternTag: 'bold',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'YOUSEF', delta: 14 } },
          { type: 'ChangeMorale', params: { delta: 7 } },
        ],
      },
      {
        id: 'ys_c1_safe',
        text: 'مراقب خیابان‌های تاریک و شیشه‌های شکسته باش یوسف.',
        nextNode: 'ys_5',
        priority: 2,
        patternTag: 'cautious',
        effects: [{ type: 'ChangeRelationship', params: { characterId: 'YOUSEF', delta: 10 } }],
      },
    ])
    .text('ys_4', 'YOUSEF', 'ایول! پنج دقیقه دیگه صدای سوت و تشویق بچه‌های شمال شهر رو می‌شنوی!', 'ys_6', { emotion: 'happy' })
    .text('ys_5', 'YOUSEF', 'حواسم هست رفیق؛ چراغ کلاهم روشنه و مسیرها رو از حفظ بلدم.', 'ys_6', { emotion: 'happy' })
    .text('ys_6', 'YOUSEF', 'می‌دونی چرا هر شب می‌خندم؟ چون دشمن می‌خواد ما اخم کنیم و بترسیم، ولی ما می‌خندیم و می‌مونیم!', 'ys_7', { emotion: 'happy' })
    .text('ys_7', 'YOUSEF', 'اگه یه روز پرچم سنگین شد، بده به من یه دور کامل دور میدان بزنم تا همه جیغ و هورا بکشن!', 'ys_8', { emotion: 'happy' })
    .end(
      'ys_8',
      'YOUSEF',
      'می‌بینمت کنار میدان، علم‌دار! پرچم رو بالا نگه دار!',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'گفتگوی پرانرژی با یوسف اسکیت‌باز که پیام امید را بین محله‌های شهر می‌چرخاند.',
            characterId: 'YOUSEF',
            memoryImportance: 4,
            memoryTags: ['یوسف', 'جوانی', 'اسکیت'],
          },
        },
      ],
      'happy'
    )
    .build();

  return [tree];
}
