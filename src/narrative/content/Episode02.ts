import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۲: «اولین پرچم» (پرده اول)
 * سارا اولین پرچم را در دست می‌گیرد، با حاج‌رضا درباره جنگ اول گفتگو می‌کند و اولین شعار شکل می‌گیرد.
 */
function buildEpisode02Tree() {
  return new DialogueWriter(
    'ep02_first_flag',
    'اولین پرچم',
    'ملاقات عمیق‌تر با حاج‌رضا، روایت جنگ اول، لحظه برداشتن پرچم و نخستین شعار جمعی.',
    2,
    1
  )
    .addTags('اصلی', 'پرچم', 'حاج‌رضا', 'شعار')
    .text(
      'ep02_1',
      'HAJREZA',
      'چهل سال پیش هم یه شب همین‌جوری بود سارا. اون موقع من جوون بودم، ولی یادمه تا علم بالا بود، دل هیچ‌کس نمی‌لرزید.',
      'ep02_2',
      { emotion: 'sad' }
    )
    .text(
      'ep02_2',
      'SARA',
      'حاج‌رضا... اگه دستام بلرزه چی؟ اگه این میله از توان من سنگین‌تر باشه؟',
      'ep02_3',
      { emotion: 'fearful' }
    )
    .choice(
      'ep02_3',
      'HAJREZA',
      'حاج‌رضا پرچم را به سوی تو دراز می‌کند. چگونه پاسخ می‌دهی؟',
      [
        {
          id: 'ep02_c_take_proud',
          text: 'پرچم را محکم بگیر: «من نگه‌ش می‌دارم، قول می‌دم.»',
          nextNode: 'ep02_4a',
          priority: 3,
          patternTag: 'heroic',
          effects: [
            { type: 'SetFlag', params: { flag: 'پرچم_برداشته_شده', flagValue: true } },
            { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 12 } },
            { type: 'ChangeMorale', params: { delta: 10 } },
            { type: 'ChangeCrowdBehavior', params: { behavior: 'CHANT' } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 8 } },
          ],
        },
        {
          id: 'ep02_c_take_together',
          text: '«با هم نگه‌ش داریم حاج‌رضا، تنها نه.»',
          nextNode: 'ep02_4b',
          priority: 2,
          patternTag: 'social',
          effects: [
            { type: 'SetFlag', params: { flag: 'پرچم_برداشته_شده', flagValue: true } },
            { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 10 } },
            { type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 8 } },
            { type: 'ChangeMorale', params: { delta: 8 } },
          ],
        },
        {
          id: 'ep02_c_hesitate',
          text: 'مکث کن و بپرس چرا این مسئولیت را به یک نوجوان می‌سپارد.',
          nextNode: 'ep02_4c',
          priority: 1,
          patternTag: 'cautious',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 5 } },
            { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 4 } },
          ],
        },
      ],
      { emotion: 'neutral' }
    )
    .text(
      'ep02_4a',
      'HAJREZA',
      'آفرین بر غیرتت! باد که توی این پارچه بیفته، نصف شهر صداش رو می‌شنوه.',
      'ep02_5',
      { emotion: 'happy' }
    )
    .text(
      'ep02_4b',
      'HAJREZA',
      'درست گفتی دخترم... این علم مال یک نفر نیست؛ دست همه این مردمه.',
      'ep02_5',
      { emotion: 'happy' }
    )
    .text(
      'ep02_4c',
      'HAJREZA',
      'چون آینده مال نسل توئه سارا. ما فقط امانت‌دارش بودیم تا برسونیم دست شما.',
      'ep02_5',
      { emotion: 'neutral' }
    )
    .event(
      'ep02_5',
      'چند ده نفر گرد میدان حلقه می‌زنند و نخستین شعار شبانه با ریتم یکنواخت در خیابان می‌پیچد: «ایران... ایران...»',
      'ep02_end',
      [
        { type: 'TriggerEvent', params: { eventName: 'FLAG_RAISED' } },
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'نخستین بار پرچم را از دست حاج‌رضا گرفتم و اولین شعار جمعی در میدان طنین انداخت.',
            characterId: 'HAJREZA',
            memoryImportance: 5,
            memoryTags: ['پرچم', 'شعار', 'اپیزود۲'],
          },
        },
      ],
      'chant_start'
    )
    .end(
      'ep02_end',
      'NARRATOR',
      'تجمع کوچک میدان دیگر خاموش نمی‌شد. این تازه آغاز راه بود.',
      [
        { type: 'CompleteQuest', params: { questId: 'q_ep01_flag' } },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep03_awake_streets' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_02: EpisodeData = {
  number: 2,
  act: 1,
  actTitle: 'پرده اول',
  title: 'اولین پرچم',
  summary: 'سارا اولین پرچم را از حاج‌رضا می‌گیرد و اولین تجمع و شعار شبانه شکل می‌گیرد.',
  estimatedMinutes: 50,
  openingTreeId: 'ep02_first_flag',
  teaserNext: 'در اپیزود بعد: مهدی آتش‌نشان در دل دود و آوار ظاهر می‌شود.',
  trees: [buildEpisode02Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue'],
};
