import type { AudioManager } from '@/audio/AudioManager';
import type { Character } from '@/character/Character';
import type { MemorySystem } from '@/narrative/MemorySystem';
import type { NarrativeManager } from '@/narrative/NarrativeManager';
import { buildDrNouriStoryTrees } from '@/narrative/content/DrNouriStory';
import { buildFatemehStoryTrees } from '@/narrative/content/FatemehStory';
import { buildHajRezaStoryTrees } from '@/narrative/content/HajRezaStory';
import { buildMehdiStoryTrees } from '@/narrative/content/MehdiStory';
import { buildNpcDialogueTrees } from '@/narrative/content/NPCTree';
import { buildSaraStoryTrees } from '@/narrative/content/SaraStory';
import { buildSideStoryTrees } from '@/narrative/content/SideStories';
import { buildYousefStoryTrees } from '@/narrative/content/YousefStory';
import type { CharacterId, EpisodeData } from '@/narrative/types';
import { EpisodeTitleCard } from '@/ui/EpisodeTitleCard';
import { MemoryJournal } from '@/ui/MemoryJournal';
import { RelationshipTracker } from '@/ui/RelationshipTracker';
import { DialogueAudio } from './DialogueAudio';
import type { DialogueBranch } from './DialogueBranch';
import type { DialogueNode } from './DialogueNode';
import type { DialogueSequence } from './DialogueSequence';
import { DialogueSystem } from './DialogueSystem';
import { DialogueTree } from './DialogueTree';
import { DialogueUI } from './DialogueUI';
import type { DialogueWorldBridge, TreeConfig } from './types';

/**
 * مدیر مرکزی سیستم دیالوگ، ژورنال خاطرات، ردیاب رابطه و کارت عنوان اپیزودها
 */
export class DialogueManager {
  public readonly dialogueSystem: DialogueSystem;
  public readonly narrativeManager: NarrativeManager;
  public readonly memorySystem: MemorySystem;
  public readonly ui: DialogueUI;
  public readonly audio: DialogueAudio;
  public readonly journal: MemoryJournal;
  public readonly relationshipTracker: RelationshipTracker;
  public readonly episodeTitleCard: EpisodeTitleCard;

  public currentDialogue: DialogueTree | null = null;
  private active = false;
  private activeNpc: Character | null = null;
  private activeSpeakers: Set<CharacterId> = new Set();
  private onStateToggleCallback: ((isActive: boolean) => void) | null = null;
  private onDialogueCompletedCallback: ((treeId: string, speakers: CharacterId[], npc: Character | null) => void) | null = null;
  private onChoiceMadeCallback: ((choiceText: string, speaker: string) => void) | null = null;
  private cinematicHandler: ((cutsceneId: string) => Promise<void>) | null = null;
  private initialized = false;

  public constructor(narrativeManager: NarrativeManager, audioManager: AudioManager) {
    this.narrativeManager = narrativeManager;
    this.memorySystem = narrativeManager.memorySystem;
    this.dialogueSystem = new DialogueSystem(narrativeManager.getStoryState());
    this.ui = new DialogueUI();
    this.audio = new DialogueAudio(audioManager);
    this.journal = new MemoryJournal(this.memorySystem);
    this.relationshipTracker = new RelationshipTracker(narrativeManager.relationshipSystem, this.memorySystem);
    this.episodeTitleCard = new EpisodeTitleCard();

    this.ui.dialogueBox.setCallbacks(
      () => this.continueDialogue(),
      () => this.skipDialogue(),
      () => {
        const node = this.dialogueSystem.getCurrentNode();
        if (node) {
          this.audio.playTypingSound(node.speaker, node.emotion);
        }
      }
    );

    this.ui.choiceMenu.setOnSelect((index: number) => {
      this.selectChoice(index);
    });
  }

  public setWorldBridge(bridge: DialogueWorldBridge): void {
    const wrappedBridge: DialogueWorldBridge = {
      ...bridge,
      onSoundCue: (cueName: string) => {
        this.audio.playDramaticCue(cueName);
        bridge.onSoundCue?.(cueName);
      },
    };
    this.dialogueSystem.setWorldBridge(wrappedBridge);
    this.narrativeManager.setWorldBridge(wrappedBridge);
  }

  public setOnDialogueStateChange(cb: (isActive: boolean) => void): void {
    this.onStateToggleCallback = cb;
  }

  public setOnDialogueCompleted(cb: (treeId: string, speakers: CharacterId[], npc: Character | null) => void): void {
    this.onDialogueCompletedCallback = cb;
  }

  public setOnChoiceMade(cb: (choiceText: string, speaker: string) => void): void {
    this.onChoiceMadeCallback = cb;
  }

  /** اتصال مدیر سینمایی برای پخش کات‌سین افتتاحیه هر اپیزود پیش از دیالوگ */
  public setCinematicHandler(cb: (cutsceneId: string) => Promise<void>): void {
    this.cinematicHandler = cb;
  }

  /** بارگذاری تمام درخت‌های دیالوگ شخصیت‌ها، NPCها، داستان‌های فرعی و اپیزود فعال */
  public async init(): Promise<void> {
    if (this.initialized) return;
    await this.ui.init();
    this.dialogueSystem.history.load();

    // ثبت درخت‌های داستان‌های شش شخصیت اصلی، شهروندان و داستان‌های فرعی
    const allTrees: TreeConfig[] = [
      ...buildSaraStoryTrees(),
      ...buildHajRezaStoryTrees(),
      ...buildMehdiStoryTrees(),
      ...buildFatemehStoryTrees(),
      ...buildYousefStoryTrees(),
      ...buildDrNouriStoryTrees(),
      ...buildNpcDialogueTrees(),
      ...buildSideStoryTrees(),
    ];

    for (const cfg of allTrees) {
      this.registerTreeConfig(cfg);
    }

    // ثبت درخت‌های اپیزود فعلی
    const ep = this.narrativeManager.episodeManager.getCurrentEpisode();
    if (ep) {
      this.registerEpisodeTrees(ep);
    }

    this.initialized = true;
  }

  public registerTreeConfig(config: TreeConfig): void {
    if (this.dialogueSystem.hasTree(config.id)) return;
    const tree = new DialogueTree(config);
    this.dialogueSystem.registerTree(config.id, tree);
  }

  public registerEpisodeTrees(episode: EpisodeData): void {
    for (const cfg of episode.trees) {
      this.registerTreeConfig(cfg);
    }
  }

  /** ثبت یک زنجیره خطی DialogueSequence به عنوان درخت دیالوگ آماده اجرا */
  public registerSequence(
    id: string,
    name: string,
    description: string,
    sequence: DialogueSequence,
    characters: CharacterId[],
    episode = 1,
    act = 1
  ): void {
    if (this.dialogueSystem.hasTree(id)) return;
    const tree = DialogueTree.fromSequence(id, name, description, sequence, characters, episode, act);
    this.dialogueSystem.registerTree(id, tree);
  }

  /** انتخاب و اجرای خودکار مناسب‌ترین شاخه دیالوگ بر اساس شرایط داستان و اولویت */
  public async startBranchedDialogue(
    branches: readonly DialogueBranch[],
    npc?: Character | null
  ): Promise<boolean> {
    const resolved = DialogueTree.resolveBranch(branches, this.narrativeManager.getStoryState());
    if (!resolved) return false;
    await this.startDialogue(resolved.entryNodeId, npc);
    return true;
  }

  /** شروع یک اپیزود کامل: نمایش کارت عنوان اپیزود، پخش کات‌سین افتتاحیه و سپس آغاز دیالوگ */
  public async playEpisodeIntro(episodeNumber: number): Promise<void> {
    const episode = await this.narrativeManager.startEpisode(episodeNumber);
    if (!episode) return;
    this.registerEpisodeTrees(episode);

    await this.episodeTitleCard.show(episode, () => this.audio.playTitleCardChime());
    if (this.cinematicHandler) {
      const epTag = String(episodeNumber).padStart(2, '0');
      await this.cinematicHandler(`ep${epTag}_c1`);
    }
    await this.startDialogue(episode.openingTreeId);
  }

  /** شروع یک درخت دیالوگ جدید (با یا بدون NPC همراه) و تعلیق کنترل حرکت گیم‌پلی */
  public async startDialogue(treeId: string, npc?: Character | null): Promise<void> {
    if (!this.dialogueSystem.hasTree(treeId)) {
      // بارگذاری تدریجی اپیزود در صورت نیاز به درختی از اپیزودهای ۲ تا ۱۰
      const match = /^ep0?(\d+)_/.exec(treeId);
      if (match) {
        const ep = await this.narrativeManager.episodeManager.loadEpisode(Number(match[1]));
        if (ep) this.registerEpisodeTrees(ep);
      }
    }

    const firstNode = this.dialogueSystem.startTree(treeId);
    if (!firstNode) return;

    this.journal.hide();
    this.relationshipTracker.hide();

    this.active = true;
    this.activeNpc = npc ?? null;
    this.activeSpeakers.clear();
    if (npc?.isAnchoredStoryNpc && npc.anchorDialogueTree !== 'npc_street_citizen') {
      const speakerId = npc.type.toUpperCase() as CharacterId;
      this.activeSpeakers.add(speakerId);
    }
    this.currentDialogue = this.dialogueSystem.activeTree;

    this.audio.startDialogue();
    this.ui.show();
    this.onStateToggleCallback?.(true);
    this.presentNode(firstNode);
  }

  /** ادامه به گره بعدی (اگر متن هنوز در حال تایپ است، ابتدا متن کامل نمایش داده می‌شود) */
  public continueDialogue(): void {
    if (!this.active) return;

    if (this.ui.dialogueBox.isStillTyping()) {
      this.ui.dialogueBox.finishTypingNow();
      return;
    }

    const current = this.dialogueSystem.getCurrentNode();
    if (!current) {
      this.endDialogue();
      return;
    }

    if (current.type === 'choice' && this.dialogueSystem.getAvailableChoices().length > 0) {
      return; // منتظر انتخاب بازیکن می‌ماند
    }

    const next = this.dialogueSystem.advance();
    if (!next) {
      this.endDialogue();
      return;
    }
    this.presentNode(next);
  }

  /** انتخاب گزینه توسط بازیکن (از طریق کلیک یا کلیدهای ۱ تا ۴) */
  public selectChoice(choiceIndex: number): void {
    if (!this.active) return;

    if (this.ui.dialogueBox.isStillTyping()) {
      this.ui.dialogueBox.finishTypingNow();
    }

    const prevNode = this.dialogueSystem.getCurrentNode();
    const res = this.dialogueSystem.selectChoice(choiceIndex);
    if (!res) return;

    this.audio.playChoiceSound();
    this.ui.clearChoices();

    if (prevNode) {
      const displayText = res.choice.getDisplayText(this.narrativeManager.getStoryState());
      this.narrativeManager.makeChoice(prevNode.id, res.choice.id, displayText, res.choice.patternTag);
      this.onChoiceMadeCallback?.(displayText, prevNode.speaker);
    }

    if (!res.nextNode) {
      this.endDialogue();
      return;
    }
    this.presentNode(res.nextNode);
  }

  /** پایان دیالوگ، بازگشت به گیم‌پلی و ذخیره خودکار وضعیت داستان */
  public endDialogue(): void {
    if (!this.active) return;
    const finishedTreeId = this.currentDialogue?.id ?? '';
    const speakers = Array.from(this.activeSpeakers);
    const npc = this.activeNpc;
    this.active = false;
    this.activeNpc = null;
    this.activeSpeakers.clear();
    this.currentDialogue = null;

    this.dialogueSystem.stopActiveTree();
    this.ui.hide();
    this.audio.endDialogue();
    this.narrativeManager.syncWorldMetrics();
    this.dialogueSystem.history.save();
    this.narrativeManager.save();
    if (finishedTreeId) {
      this.onDialogueCompletedCallback?.(finishedTreeId, speakers, npc);
    }
    this.onStateToggleCallback?.(false);
  }

  /** درخواست رد کردن دیالوگ با پنجره تأیید (کلید Esc) */
  public requestSkipConfirm(): void {
    if (!this.active) return;
    if (this.ui.dialogueBox.isSkipConfirmOpen()) {
      this.ui.dialogueBox.closeSkipConfirm();
    } else {
      this.ui.dialogueBox.openSkipConfirm();
    }
  }

  public skipDialogue(): void {
    this.endDialogue();
  }

  public isDialogueActive(): boolean {
    return this.active;
  }

  public isOverlayOpen(): boolean {
    return this.active || this.episodeTitleCard.isVisible() || this.journal.isVisible() || this.relationshipTracker.isVisible();
  }

  public getCurrentNode(): DialogueNode | null {
    return this.dialogueSystem.getCurrentNode();
  }

  public update(dt: number): void {
    this.narrativeManager.update(dt);
    this.ui.update(dt);
  }

  public render(): void {
    // رندر متن و پرتره در DialogueBox و CharacterPortrait از طریق Canvas 2D به‌روزرسانی می‌شود
  }

  private presentNode(node: DialogueNode): void {
    this.narrativeManager.syncWorldMetrics();
    if (node.speaker !== 'NARRATOR' && node.speaker !== 'PLAYER') {
      this.activeSpeakers.add(node.speaker);
    }
    this.ui.displayNode(node);

    if (node.metadata.voiceCue) {
      this.audio.playDramaticCue(node.metadata.voiceCue);
    } else if (node.emotion !== 'neutral') {
      this.audio.playEmotionSound(node.emotion);
    }

    if (this.activeNpc && node.speaker !== 'NARRATOR') {
      this.activeNpc.playAnimation('emotion_emphasis', 0.16, 1.0);
    }

    const choices = this.dialogueSystem.getAvailableChoices();
    if (node.type === 'choice' && choices.length > 0) {
      this.ui.displayChoices(choices, this.narrativeManager.getStoryState());
    } else {
      this.ui.clearChoices();
    }
  }

  public dispose(): void {
    this.endDialogue();
    this.ui.dispose();
    this.audio.dispose();
    this.journal.dispose();
    this.relationshipTracker.dispose();
    this.episodeTitleCard.dispose();
  }
}
