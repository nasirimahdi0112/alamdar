import { DialogueWriter } from '@/dialogue/DialogueWriter';
import type { EpisodeData } from '../types';

/**
 * اپیزود ۱: «شب اول» (پرده اول)
 * شب اول جنگ؛ سارا در اتاقش است که صدای انفجار می‌آید، به خیابان می‌رود و اولین پرچم را می‌بیند.
 */
function buildEpisode01Opening() {
  return new DialogueWriter(
    'ep01_opening',
    'شب اول — بیداری در تاریکی',
    'سارا با صدای اولین انفجار از اتاقش بیرون می‌آید و با شهر بیدار و نخستین پرچم روبه‌رو می‌شود.',
    1,
    1
  )
    .addTags('اصلی', 'شب_اول', 'سارا', 'پرچم')
    .cutscene(
      'ep01_cutscene',
      'تهران، شب اول. سکوت پاییزی خیابان‌ها با لرزش دوردست افق می‌شکند و پنجره‌ها یکی‌یکی روشن می‌شوند.',
      'ep01_n1',
      'pan_sky'
    )
    .text(
      'ep01_n1',
      'NARRATOR',
      'شب اول بود. هیچ‌کس باور نمی‌کرد که این شب، شروع چیزی باشد که ۲۰۰ شب ادامه پیدا کند.',
      'ep01_n2'
    )
    .text(
      'ep01_n2',
      'NARRATOR',
      'سارا در اتاقش بود. کتاب‌هایش باز بودند. فردا امتحان داشت.',
      'ep01_n3'
    )
    .text(
      'ep01_n3',
      'SARA',
      'فقط یه امتحان ساده ریاضی بود. هیچ‌وقت فکر نمی‌کردم اون امتحان رو هیچ‌وقت ندَم.',
      'ep01_n4',
      { emotion: 'sad' }
    )
    .event(
      'ep01_n4',
      'صدای مهیب انفجاری از دوردست شیشه‌های اتاق را می‌لرزاند و نور نارنجی لرزانی در افق می‌پیچد...',
      'ep01_n5',
      [
        { type: 'TriggerEvent', params: { eventName: 'EXPLOSION' } },
        {
          type: 'AddMemory',
          params: {
            memoryDescription: 'شنیدن اولین صدای انفجار شب اول؛ لحظه‌ای که آرامش اتاق برای همیشه تغییر کرد.',
            characterId: 'SARA',
            memoryImportance: 5,
            memoryTags: ['شب_اول', 'انفجار', 'سارا'],
          },
        },
      ],
      'explosion_distant'
    )
    .text(
      'ep01_n5',
      'SARA',
      'اون صدا... اولین بار بود که می‌شنیدم. فکر کردم رعد و برقه.',
      'ep01_n6',
      { emotion: 'fearful' }
    )
    .choice(
      'ep01_n6',
      'SARA',
      'قلبم تند می‌زد. در اون لحظه اول باید چه کار می‌کردم؟',
      [
        {
          id: 'ep01_c1_window',
          text: 'از پنجره بیرون رو نگاه کن',
          nextNode: 'ep01_n7a',
          priority: 3,
          patternTag: 'cautious',
          effects: [
            { type: 'SetVariable', params: { variable: 'روحیه_سارا', variableValue: 62 } },
            {
              type: 'AddMemory',
              params: {
                memoryDescription: 'از پشت پنجره آسمان شب اول را دیدم؛ پر از نورهایی که ستاره نبودند.',
                characterId: 'SARA',
                memoryImportance: 3,
                memoryTags: ['آسمان', 'پنجره'],
              },
            },
          ],
        },
        {
          id: 'ep01_c1_call',
          text: 'به خانواده‌ات زنگ بزن',
          nextNode: 'ep01_n7b',
          priority: 2,
          patternTag: 'peaceful',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'SARA', delta: 6 } },
            { type: 'SetVariable', params: { variable: 'روحیه_سارا', variableValue: 65 } },
            {
              type: 'AddMemory',
              params: {
                memoryDescription: 'با دست‌های لرزان شماره مادر را گرفتم و صدای بوق ممتد در سکوت پیچید.',
                characterId: 'SARA',
                memoryImportance: 4,
                memoryTags: ['خانواده', 'تلفن'],
              },
            },
          ],
        },
        {
          id: 'ep01_c1_outside',
          text: 'از خانه بیرون برو',
          nextNode: 'ep01_n7c',
          priority: 1,
          patternTag: 'bold',
          effects: [
            { type: 'SetFlag', params: { flag: 'سارا_بیرون_رفت', flagValue: true } },
            { type: 'ChangeMorale', params: { delta: 4 } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 5 } },
            {
              type: 'AddMemory',
              params: {
                memoryDescription: 'بی‌درنگ از خانه بیرون رفتم؛ انگار صدای شهر مرا به خیابان می‌خواند.',
                characterId: 'SARA',
                memoryImportance: 4,
                memoryTags: ['شجاعت', 'خیابان'],
              },
            },
          ],
        },
      ],
      { emotion: 'surprised' }
    )
    .text(
      'ep01_n7a',
      'SARA',
      'از پنجره نگاه کردم. آسمون... آسمون پر بود از نور. نه ستاره. نورهای دیگه.',
      'ep01_n8',
      { emotion: 'surprised' }
    )
    .text(
      'ep01_n7b',
      'SARA',
      'گوشیم رو برداشتم. دستم می‌لرزید. شماره مامان رو گرفتم. بوق می‌خورد.',
      'ep01_n8',
      { emotion: 'fearful' }
    )
    .text(
      'ep01_n7c',
      'SARA',
      'نمی‌دونم چرا، ولی پام رو کردم و رفتم بیرون. انگار یه چیزی صدام می‌کرد.',
      'ep01_n8',
      { emotion: 'neutral' }
    )
    .text('ep01_n8', 'NARRATOR', 'هر سه راه، به یک جا ختم می‌شد. خیابان.', 'ep01_n9', {
      effects: [{ type: 'SetFlag', params: { flag: 'سارا_بیرون_رفت', flagValue: true } }],
    })
    .text(
      'ep01_n9',
      'SARA',
      'خیابون پر بود از آدم. همه نگاه آسمون بودن. بعضیا گریه می‌کردن. بعضیا دعا می‌خوندن.',
      'ep01_n10',
      { emotion: 'sad' }
    )
    .choice(
      'ep01_n10',
      'SARA',
      'در میان همهمه مردم زیر چراغ‌های نارنجی خیابان، کدام سو بروم؟',
      [
        {
          id: 'ep01_c2_crowd',
          text: 'به جمعیت نزدیک شو',
          nextNode: 'ep01_n11a',
          priority: 3,
          patternTag: 'social',
          effects: [
            { type: 'ChangeMorale', params: { delta: 5 } },
            { type: 'ChangeRelationship', params: { characterId: 'FATEMEH', delta: 5 } },
            { type: 'ChangeCrowdBehavior', params: { behavior: 'GATHER' } },
          ],
        },
        {
          id: 'ep01_c2_wall',
          text: 'کنار دیوار بایست و نگاه کن',
          nextNode: 'ep01_n11b',
          priority: 2,
          patternTag: 'solitary',
          effects: [
            { type: 'ChangeRelationship', params: { characterId: 'DRNOURI', delta: 6 } },
            { type: 'SetVariable', params: { variable: 'روحیه_سارا', variableValue: 55 } },
          ],
        },
        {
          id: 'ep01_c2_plaza',
          text: 'به سمت میدان برو',
          nextNode: 'ep01_n11c',
          priority: 1,
          patternTag: 'heroic',
          effects: [
            { type: 'SetFlag', params: { flag: 'سارا_پرچم_دید', flagValue: true } },
            { type: 'ChangeMorale', params: { delta: 8 } },
            { type: 'ChangeRelationship', params: { characterId: 'HAJREZA', delta: 8 } },
            { type: 'ChangeEnding', params: { endingId: 'ending_a', delta: 6 } },
          ],
        },
      ],
      { emotion: 'neutral' }
    )
    .text(
      'ep01_n11a',
      'SARA',
      'میان همسایه‌ها ایستادم. شانه‌به‌شانه هم بودن، ترس رو نصف می‌کرد. پیرمردی با عصا سمت میدان اشاره کرد.',
      'ep01_n12',
      { emotion: 'happy' }
    )
    .text(
      'ep01_n11b',
      'SARA',
      'تکیه دادم به دیوار آجری کوچه. از اون گوشه می‌تونستم صورت همه رو ببینم؛ ترس بود، اما هیچ‌کس فرار نمی‌کرد.',
      'ep01_n12',
      { emotion: 'neutral' }
    )
    .text(
      'ep01_n11c',
      'SARA',
      'قدم‌هام خودشون من رو کشوندن سمت میدان مرکزی. وسط میدان، توی باد شب، سه رنگ سبز و سفید و قرمز می‌درخشید.',
      'ep01_n12',
      { emotion: 'happy' }
    )
    .text(
      'ep01_n12',
      'HAJREZA',
      'نترس دخترم... هر وقت آسمون تاریک می‌شه، همین پرچم نشون می‌ده هنوز سر پا هستیم.',
      'ep01_end',
      {
        emotion: 'neutral',
        effects: [
          { type: 'SetFlag', params: { flag: 'سارا_پرچم_دید', flagValue: true } },
          { type: 'SetFlag', params: { flag: 'سارا_با_حاجرضا_ملاقات_کرد', flagValue: true } },
          {
            type: 'StartQuest',
            params: {
              questId: 'q_ep01_flag',
              questTitle: 'نگهبانی از نخستین پرچم',
              questDescription: 'با کلید Q پرچم میدان را در دست بگیر و با مردم خیابان گفتگو کن.',
            },
          },
          {
            type: 'AddMemory',
            params: {
              memoryDescription: 'دیدار نخست با حاج‌رضا زیر نور پرچم میدان مرکزی در شب اول.',
              characterId: 'HAJREZA',
              memoryImportance: 5,
              memoryTags: ['حاج‌رضا', 'پرچم', 'میدان'],
            },
          },
        ],
      }
    )
    .end(
      'ep01_end',
      'NARRATOR',
      'میدان مرکزی حالا پیش روی توست. با کلید Q می‌توانی پرچم را برداری، با E با شهروندان گفتگو کنی و با J خاطرات این شب را مرور کنی.',
      [{ type: 'UnlockDialogue', params: { dialogueId: 'ep02_first_flag' } }],
      'neutral'
    )
    .build();
}

export const EPISODE_01: EpisodeData = {
  number: 1,
  act: 1,
  actTitle: 'پرده اول',
  title: 'شب اول',
  summary: 'شب اول جنگ. سارا، دختر ۱۷ ساله، با صدای انفجار به خیابان می‌آید و نخستین پرچم و حاج‌رضا را می‌بیند.',
  estimatedMinutes: 45,
  openingTreeId: 'ep01_opening',
  teaserNext: 'در اپیزود بعد: سارا برای اولین بار پرچم را بر دوش می‌گیرد و اولین شعار شبانه شکل می‌گیرد.',
  trees: [buildEpisode01Opening()],
  unlockedRegions: ['central_plaza', 'north_avenue'],
};
