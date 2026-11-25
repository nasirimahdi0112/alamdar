import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۷: «شب دویستم» (پرده دوم)
 * اوج حماسه، بزرگ‌ترین تجمع شهر و برافراشتن پرچم ۵۰ متری روی دستان مردم.
 */
function buildEpisode07Tree() {
  return new DialogueWriter(
    'ep07_night_200',
    'شب دویستم',
    'اوج حماسه؛ دویستمین شب بیداری، بزرگ‌ترین تجمع شهر و پرچم پنجاه‌متری.',
    7,
    2
  )
    .addTags('اصلی', 'شب_دویستم', 'پرچم_۵۰متری')
    .cutscene(
      'ep07_1',
      'شب دویستم. خیابان‌ها تا افق از نور چراغ‌قوه‌ها و صدای هم‌نفس هزاران شهروند موج می‌زند.',
      'ep07_2',
      'aerial_sweep'
    )
    .text(
      'ep07_2',
      'SARA',
      'دویست شب گذشت... از اون اتاق کوچیک و کتاب ریاضی رسیدیم به این دریای آدم و این پرچم پنجاه‌متری!',
      'ep07_3',
      { emotion: 'happy' }
    )
    .choice(
      'ep07_3',
      'HAJREZA',
      'همه شش همراه در مرکز میدان گرد هم آمده‌اند. کدام شعار را برای اوج شب دویستم آغاز می‌کنی؟',
      [
        {
          id: 'ep07_c_chant_alam',
          text: '«علم بر زمین نمی‌ماند!» — دعوت کل میدان به موج هم‌صدا',
          nextNode: 'ep07_4a',
          priority: 3,
          patternTag: 'heroic',
          effects: [
            { type: 'ChangeMorale', params: { delta: 20 } },
            { type: 'TriggerEvent', params: { eventName: 'FLAG_RAISED' } },
            { type: 'ChangeCrowdBehavior', params: { behavior: 'CELEBRATE' } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 15 } },
          ],
        },
        {
          id: 'ep07_c_chant_secret',
          text: '«و اگر لازم باشد، شب دویست‌ویکم هم می‌مانیم!»',
          nextNode: 'ep07_4b',
          priority: 4,
          isHidden: true,
          tooltip: 'بازشده با پیوند بالا و کشف راز شب‌ها',
          conditions: [{ type: 'MoraleLevel', params: { operator: '>=', value: 65 } }],
          patternTag: 'bold',
          effects: [
            { type: 'SetFlag', params: { flag: 'راز_شب_دویست_و_یکم', flagValue: true } },
            { type: 'ChangeEnding', params: { endingId: 'ending_secret', delta: 35 } },
            { type: 'ChangeMorale', params: { delta: 22 } },
          ],
        },
      ],
      { emotion: 'happy' }
    )
    .text('ep07_4a', 'HAJREZA', 'بشنو! از چهار جهت شهر جواب می‌دن... این صدا تا قرن‌ها خاموش نمی‌شه.', 'ep07_end', { emotion: 'happy' })
    .text('ep07_4b', 'DRNOURI', 'شب دویست‌ویکم... تو تازه معنای واقعی تداوم تاریخ را به زبان آوردی.', 'ep07_end', { emotion: 'surprised' })
    .end(
      'ep07_end',
      'NARRATOR',
      'پرچم پنجاه‌متری بر فراز دست‌های هزاران نفر به پرواز درآمد و آسمان شب دویستم روشن‌تر از روز شد.',
      [
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'شب دویستم؛ برافراشتن پرچم ۵۰ متری بر دوش هزاران نفر در میدان مرکزی.',
            characterId: 'SARA',
            memoryImportance: 5,
            memoryTags: ['شب_دویستم', 'حماسه', 'اپیزود۷'],
          },
        },
        { type: 'UnlockDialogue', params: { dialogueId: 'ep08_banner_stands' } },
      ],
      'happy'
    )
    .build();
}

export const EPISODE_07: EpisodeData = {
  number: 7,
  act: 2,
  actTitle: 'پرده دوم',
  title: 'شب دویستم',
  summary: 'اوج حماسه، بزرگ‌ترین تجمع شهر و به اهتزاز درآمدن پرچم ۵۰ متری.',
  estimatedMinutes: 55,
  openingTreeId: 'ep07_night_200',
  teaserNext: 'در اپیزود بعد: پایان جنگ، میراث شب‌ها و انتخاب نهایی.',
  trees: [buildEpisode07Tree()],
  unlockedRegions: ['central_plaza', 'north_avenue', 'south_avenue', 'east_boulevard', 'west_boulevard', 'ring_road'],
};
