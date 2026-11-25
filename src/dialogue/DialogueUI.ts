import { SubtitleSystem } from '@/audio/SubtitleSystem';
import type { StoryStateSnapshot } from '@/narrative/types';
import { ChoiceMenu } from '@/ui/ChoiceMenu';
import { DialogueBox } from '@/ui/DialogueBox';
import type { CharacterPortrait } from '@/ui/CharacterPortrait';
import type { DialogueChoice } from './DialogueChoice';
import type { DialogueNode } from './DialogueNode';

/**
 * لایه یکپارچه رابط کاربری دیالوگ: هماهنگ‌سازی DialogueBox، ChoiceMenu، پرتره و SubtitleSystem
 */
export class DialogueUI {
  public readonly dialogueBox: DialogueBox;
  public readonly choiceMenu: ChoiceMenu;
  public readonly portrait: CharacterPortrait;
  public readonly subtitleSystem: SubtitleSystem;
  public isVisible = false;

  public constructor(parent?: HTMLElement) {
    const root = parent ?? document.getElementById('ui-overlay') ?? document.body;
    this.dialogueBox = new DialogueBox(root);
    this.portrait = this.dialogueBox.portrait;
    this.choiceMenu = new ChoiceMenu(this.dialogueBox.getRootElement());
    this.subtitleSystem = new SubtitleSystem(root);
  }

  public async init(): Promise<void> {
    await this.dialogueBox.renderer.init();
  }

  public show(): void {
    this.isVisible = true;
    this.dialogueBox.show();
  }

  public hide(): void {
    this.isVisible = false;
    this.clearChoices();
    this.dialogueBox.hide();
  }

  public displayNode(node: DialogueNode): void {
    this.dialogueBox.displayNode(node);
  }

  public displayChoices(choices: DialogueChoice[], state?: StoryStateSnapshot): void {
    this.choiceMenu.showChoices(choices, state);
  }

  public clearChoices(): void {
    this.choiceMenu.clear();
  }

  public update(dt: number): void {
    if (this.isVisible) {
      this.dialogueBox.update(dt);
      this.choiceMenu.update(dt);
    }
    this.subtitleSystem.update(dt);
  }

  public dispose(): void {
    this.choiceMenu.dispose();
    this.dialogueBox.dispose();
    this.subtitleSystem.dispose();
  }
}
