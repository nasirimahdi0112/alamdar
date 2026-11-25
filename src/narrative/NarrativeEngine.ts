import type { DialogueWorldBridge } from '@/dialogue/types';
import { ActManager } from './ActManager';
import { ChoiceTracker } from './ChoiceTracker';
import { Consequence, ConsequenceSystem } from './ConsequenceSystem';
import { EndingSystem } from './EndingSystem';
import { EpisodeManager } from './EpisodeManager';
import { MemorySystem } from './MemorySystem';
import { RelationshipSystem } from './RelationshipSystem';
import { StoryGraph } from './StoryGraph';
import { StoryNode } from './StoryNode';
import { StoryState } from './StoryState';

/**
 * هسته منطقی روایت که گراف داستان، پیامدهای زنجیره‌ای و همگام‌سازی سیستم‌های روایت را هدایت می‌کند
 */
export class NarrativeEngine {
  public readonly storyState: StoryState;
  public readonly storyGraph: StoryGraph;
  public readonly actManager: ActManager;
  public readonly episodeManager: EpisodeManager;
  public readonly memorySystem: MemorySystem;
  public readonly relationshipSystem: RelationshipSystem;
  public readonly choiceTracker: ChoiceTracker;
  public readonly consequenceSystem: ConsequenceSystem;
  public readonly endingSystem: EndingSystem;

  public constructor() {
    this.storyState = new StoryState();
    this.storyGraph = new StoryGraph();
    this.actManager = new ActManager();
    this.episodeManager = new EpisodeManager();
    this.memorySystem = new MemorySystem();
    this.relationshipSystem = new RelationshipSystem();
    this.choiceTracker = new ChoiceTracker();
    this.consequenceSystem = new ConsequenceSystem();
    this.endingSystem = new EndingSystem();
  }

  /** ساخت گراف کلان ۱۰ اپیزود اولیه و پیامدهای تأخیری و زنجیره‌ای بین اپیزودها */
  public buildStoryGraph(): void {
    const epTitles = [
      'شب اول',
      'اولین پرچم',
      'خیابان‌های بیدار',
      'باران و پرچم',
      '۴۰۰ شهر',
      'سقوط و برخاستن',
      'شب دویستم',
      'علم بر زمین نمی‌ماند',
      'خاطره‌ها',
      'فردا',
    ];

    for (let i = 0; i < epTitles.length; i++) {
      const epNum = i + 1;
      const actNum = epNum <= 5 ? 1 : 2;
      const id = `ep_${String(epNum).padStart(2, '0')}`;
      this.storyGraph.addNode(
        new StoryNode({
          id,
          type: 'episode',
          title: epTitles[i],
          description: `اپیزود ${epNum} از حماسه ۲۰۰ شب`,
          episode: epNum,
          act: actNum,
          prerequisites: epNum > 1 ? [`ep:${epNum - 1}`] : [],
          unlocks: epNum < epTitles.length ? [`ep_${String(epNum + 1).padStart(2, '0')}`] : ['ending_a', 'ending_b', 'ending_c', 'ending_secret'],
          isMainStory: true,
        })
      );
      if (epNum > 1) {
        this.storyGraph.addEdge(`ep_${String(epNum - 1).padStart(2, '0')}`, id);
      }
    }

    const endingIds = ['ending_a', 'ending_b', 'ending_c', 'ending_secret'] as const;
    for (const eid of endingIds) {
      const detail = this.endingSystem.getEndingDetails(eid);
      this.storyGraph.addNode(
        new StoryNode({
          id: eid,
          type: 'ending',
          title: detail.title,
          description: detail.description,
          episode: 10,
          act: 2,
          isMainStory: !detail.isHidden,
        })
      );
      this.storyGraph.addEdge('ep_10', eid);
    }

    // ثبت پیامدهای تأخیری و شرطی (نمونه: کمک در اپیزود ۳ باعث افزایش روحیه در اپیزود ۷ می‌شود)
    this.consequenceSystem.addConsequence(
      new Consequence({
        id: 'cons_ep03_family_returns',
        sourceChoice: 'ep03_c_dig',
        description: 'خانواده‌ای که در اپیزود ۳ نجات دادی در شب دویستم با پرچم به میدان بازمی‌گردند.',
        triggerCondition: {
          type: 'AND',
          params: {
            children: [
              { type: 'HasFlag', params: { flag: 'خانواده_نجات_یافت', expected: true } },
              { type: 'EpisodeProgress', params: { value: 7 } },
            ],
          },
        },
        effects: [
          { type: 'ChangeMorale', params: { delta: 10 } },
          {
            type: 'AddMemory',
            params: {
              memoryDescription: 'خانواده نجات‌یافته اپیزود ۳ در شب دویستم به میدان آمدند و دستت را فشردند.',
              characterId: 'MEHDI',
              memoryImportance: 5,
              memoryTags: ['پیامد', 'نجات', 'شب_دویستم'],
            },
          },
        ],
        episode: 7,
      })
    );
  }

  /** همگام‌سازی لحظه‌ای روابط، خاطرات، پیامدها و امتیاز پایان‌بندی‌ها */
  public syncSystems(bridge?: DialogueWorldBridge): void {
    // همگام‌سازی مقادیر روابط از StoryState به RelationshipSystem و برعکس
    for (const rel of this.relationshipSystem.getAllMainRelationships()) {
      const stateVal = this.storyState.getRelationship(rel.characterId);
      if (stateVal !== rel.level) {
        this.relationshipSystem.changeRelationship(
          rel.characterId,
          stateVal - rel.level,
          'تصمیم در گفتگو',
          this.storyState.currentEpisode
        );
      }
    }

    // همگام‌سازی خاطرات ثبت‌شده در StoryState با MemorySystem
    for (const mem of this.storyState.memories) {
      this.memorySystem.addMemory(mem);
    }

    if (bridge?.getCrowdSize) {
      this.storyState.crowdSize = bridge.getCrowdSize();
    }
    if (bridge?.getMorale) {
      this.storyState.morale = bridge.getMorale();
    }

    this.consequenceSystem.update(this.storyState, bridge);
    this.endingSystem.updateProgress(this.storyState);
  }
}
