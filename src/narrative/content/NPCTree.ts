import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { TreeConfig } from '@/dialogue/types';

/**
 * درخت‌های دیالوگ پویا برای شهروندان و NPCهای خیابان (واکنش‌گرا به روحیه، پرچم و روابط)
 */
export function buildNpcDialogueTrees(): TreeConfig[] {
  const streetCitizen = new DialogueWriter(
    'npc_street_citizen',
    'گفتگو با شهروندان شب',
    'گفتگوی شاخه‌ای با شهروندان میدان که بر اساس وضعیت پرچم و روحیه جمعی واکنش نشان می‌دهند.',
    1,
    1
  )
    .setMainStory(false)
    .addTags('شهروند', 'تعامل', 'خیابان')
    .text(
      'npc_1',
      'FATEMEH',
      'سلام همسایه! هوای امشب سرد شده ولی دل‌ها اینجا گرمه. از طرف میدان مرکزی میای؟',
      'npc_2',
      { emotion: 'happy' }
    )
    .choice('npc_2', 'FATEMEH', 'چه پاسخی به همسایه می‌دهی؟', [
      {
        id: 'npc_c_encourage',
        text: 'بله! پرچم بالاست و مردم دارن جمع می‌شن. شما هم بیاید میدان!',
        nextNode: 'npc_3a',
        priority: 3,
        patternTag: 'social',
        effects: [
          { type: 'ChangeMorale', params: { delta: 4 } },
          { type: 'ChangeCrowdBehavior', params: { behavior: 'GATHER' } },
        ],
      },
      {
        id: 'npc_c_chant',
        text: 'بیایید با هم یک شعار هماهنگ شروع کنیم تا کوچه بیدار بشه!',
        nextNode: 'npc_3b',
        priority: 2,
        patternTag: 'bold',
        effects: [
          { type: 'ChangeMorale', params: { delta: 5 } },
          { type: 'ChangeCrowdBehavior', params: { behavior: 'CHANT' } },
        ],
      },
      {
        id: 'npc_c_check_safe',
        text: 'فقط خواستم مطمئن بشم حال شما و خانواده‌تون خوبه.',
        nextNode: 'npc_3c',
        priority: 1,
        patternTag: 'peaceful',
        effects: [
          { type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 4 } },
        ],
      },
    ])
    .end('npc_3a', 'FATEMEH', 'حتماً! الان بقیه اهالی کوچه رو هم صدا می‌زنم و میایم وسط میدان.', [], 'happy')
    .end('npc_3b', 'FATEMEH', 'پایه‌ام! همین الان صداش رو می‌ندازیم توی کل خیابان!', [], 'happy')
    .end('npc_3c', 'FATEMEH', 'ممنون از مهربونیت؛ وقتی حواسمون به هم باشه هیچ غمی نیست.', [], 'happy')
    .build();

  return [streetCitizen];
}
