import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import { DialogueRenderer } from '@/dialogue/DialogueRenderer';
import type { DialogueNode } from '@/dialogue/DialogueNode';
import { CharacterPortrait } from './CharacterPortrait';

/**
 * جعبه دیالوگ فارسی راست‌به‌چپ با حاشیه طلایی، پرتره متحرک، انیمیشن تایپ و تأیید رد کردن با Esc
 */
export class DialogueBox {
  public readonly portrait: CharacterPortrait;
  public readonly renderer: DialogueRenderer;

  private readonly root: HTMLDivElement;
  private readonly boxWrap: HTMLDivElement;
  private readonly speakerEl: HTMLDivElement;
  private readonly episodeBadgeEl: HTMLSpanElement;
  private readonly textCanvas: HTMLCanvasElement;
  private readonly continueEl: HTMLDivElement;
  private readonly skipConfirmEl: HTMLDivElement;

  private fullText = '';
  private displayedProgress = 0;
  private elapsedSinceNode = 0;
  private totalTime = 0;
  private isTyping = false;
  private visible = false;
  private skipPromptOpen = false;

  private onAdvanceCallback: (() => void) | null = null;
  private onSkipCallback: (() => void) | null = null;
  private onTypeTickCallback: (() => void) | null = null;
  private lastTypedCharIndex = 0;

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'dlg-root';

    this.boxWrap = document.createElement('div');
    this.boxWrap.className = 'dlg-box-wrap';

    // جایگاه پرتره در سمت راست جعبه (استاندارد فارسی RTL)
    const portraitSlot = document.createElement('div');
    portraitSlot.className = 'dlg-portrait-slot';
    this.portrait = new CharacterPortrait(portraitSlot);

    const contentCol = document.createElement('div');
    contentCol.className = 'dlg-content-col';

    const headerRow = document.createElement('div');
    headerRow.className = 'dlg-header-row';

    this.speakerEl = document.createElement('div');
    this.speakerEl.className = 'dlg-speaker-name';
    this.speakerEl.textContent = 'راوی';

    const metaBadges = document.createElement('div');
    metaBadges.className = 'dlg-meta-badges';

    this.episodeBadgeEl = document.createElement('span');
    this.episodeBadgeEl.textContent = 'اپیزود ۱';

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'dlg-skip-btn';
    skipBtn.textContent = 'رد کردن (Esc)';
    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSkipConfirm();
    });

    metaBadges.appendChild(this.episodeBadgeEl);
    metaBadges.appendChild(skipBtn);
    headerRow.appendChild(this.speakerEl);
    headerRow.appendChild(metaBadges);

    this.textCanvas = document.createElement('canvas');
    this.textCanvas.className = 'dlg-text-canvas';
    this.renderer = new DialogueRenderer();
    this.renderer.attachCanvas(this.textCanvas);

    const footerRow = document.createElement('div');
    footerRow.className = 'dlg-footer-row';

    const hintEl = document.createElement('span');
    hintEl.textContent = 'Space یا کلیک: ادامه | ۱ تا ۴: انتخاب گزینه';

    this.continueEl = document.createElement('div');
    this.continueEl.className = 'dlg-continue-indicator';
    this.continueEl.innerHTML = '<span>ادامه</span><span class="dlg-continue-triangle"></span>';

    footerRow.appendChild(hintEl);
    footerRow.appendChild(this.continueEl);

    contentCol.appendChild(headerRow);
    contentCol.appendChild(this.textCanvas);
    contentCol.appendChild(footerRow);

    this.boxWrap.appendChild(portraitSlot);
    this.boxWrap.appendChild(contentCol);
    this.boxWrap.addEventListener('click', () => {
      if (!this.skipPromptOpen) {
        this.onAdvanceCallback?.();
      }
    });

    // پنجره تأیید رد کردن دیالوگ (Esc)
    this.skipConfirmEl = document.createElement('div');
    this.skipConfirmEl.className = 'dlg-skip-confirm';
    const confirmText = document.createElement('div');
    confirmText.textContent = 'آیا مطمئن هستید می‌خواهید این گفتگو را رد کنید؟';
    const actions = document.createElement('div');
    actions.className = 'dlg-skip-actions';

    const yesBtn = document.createElement('button');
    yesBtn.type = 'button';
    yesBtn.className = 'dlg-skip-btn';
    yesBtn.textContent = 'بله، رد کن';
    yesBtn.addEventListener('click', () => {
      this.closeSkipConfirm();
      this.onSkipCallback?.();
    });

    const noBtn = document.createElement('button');
    noBtn.type = 'button';
    noBtn.className = 'dlg-skip-btn';
    noBtn.textContent = 'ادامه گفتگو';
    noBtn.addEventListener('click', () => {
      this.closeSkipConfirm();
    });

    actions.appendChild(yesBtn);
    actions.appendChild(noBtn);
    this.skipConfirmEl.appendChild(confirmText);
    this.skipConfirmEl.appendChild(actions);

    this.root.appendChild(this.boxWrap);
    this.root.appendChild(this.skipConfirmEl);
    parent.appendChild(this.root);
  }

  public getRootElement(): HTMLDivElement {
    return this.root;
  }

  public setCallbacks(
    onAdvance: () => void,
    onSkip: () => void,
    onTypeTick: () => void
  ): void {
    this.onAdvanceCallback = onAdvance;
    this.onSkipCallback = onSkip;
    this.onTypeTickCallback = onTypeTick;
  }

  public show(): void {
    this.visible = true;
    this.root.classList.add('visible');
  }

  public hide(): void {
    this.visible = false;
    this.isTyping = false;
    this.portrait.setTalking(false);
    this.closeSkipConfirm();
    this.root.classList.remove('visible');
  }

  public openSkipConfirm(): void {
    this.skipPromptOpen = true;
    this.skipConfirmEl.classList.add('visible');
  }

  public closeSkipConfirm(): void {
    this.skipPromptOpen = false;
    this.skipConfirmEl.classList.remove('visible');
  }

  public isSkipConfirmOpen(): boolean {
    return this.skipPromptOpen;
  }

  public displayNode(node: DialogueNode): void {
    const profile = DIALOGUE_CONFIG.CHARACTERS[node.speaker];
    this.speakerEl.textContent = profile.name;
    this.speakerEl.style.color = profile.color;
    this.episodeBadgeEl.textContent = `اپیزود ${this.toPersianDigits(String(node.metadata.episode))}`;

    this.portrait.setCharacter(node.speaker, node.emotion);
    this.fullText = node.text;
    this.displayedProgress = 0;
    this.elapsedSinceNode = 0;
    this.lastTypedCharIndex = 0;
    this.isTyping = node.text.length > 0;
    this.portrait.setTalking(this.isTyping);
    this.continueEl.classList.toggle('visible', !this.isTyping);
    this.renderer.renderTypingEffect(this.fullText, this.isTyping ? 0 : 1, this.totalTime);
  }

  /** تکمیل فوری متن در حال تایپ (با رعایت تأخیر ایمن رد شدن) */
  public finishTypingNow(): boolean {
    if (!this.isTyping) return false;
    if (this.elapsedSinceNode < DIALOGUE_CONFIG.DISPLAY.TEXT_SKIP_DELAY) {
      return true; // هنوز در بازه تأخیر اولیه است، ولی به گره بعد نرود
    }
    this.displayedProgress = 1;
    this.isTyping = false;
    this.portrait.setTalking(false);
    this.continueEl.classList.add('visible');
    this.renderer.renderTypingEffect(this.fullText, 1, this.totalTime);
    return true;
  }

  public isStillTyping(): boolean {
    return this.isTyping;
  }

  public update(dt: number): void {
    if (!this.visible) return;
    this.totalTime += dt;
    this.elapsedSinceNode += dt;

    if (this.isTyping && this.fullText.length > 0) {
      const charsPerSec = DIALOGUE_CONFIG.DISPLAY.TEXT_SPEED;
      const step = (charsPerSec * dt) / Math.max(1, this.fullText.length);
      this.displayedProgress = Math.min(1, this.displayedProgress + step);

      const currentCharIdx = Math.floor(this.displayedProgress * this.fullText.length);
      if (currentCharIdx > this.lastTypedCharIndex) {
        this.lastTypedCharIndex = currentCharIdx;
        this.onTypeTickCallback?.();
      }

      if (this.displayedProgress >= 1) {
        this.isTyping = false;
        this.portrait.setTalking(false);
        this.continueEl.classList.add('visible');
      }
      this.renderer.renderTypingEffect(this.fullText, this.displayedProgress, this.totalTime);
    } else if (this.fullText.length > 0) {
      this.renderer.renderTypingEffect(this.fullText, 1, this.totalTime);
    }

    this.portrait.update(dt);
  }

  private toPersianDigits(text: string): string {
    return text.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public dispose(): void {
    this.portrait.dispose();
    this.renderer.dispose();
    this.root.remove();
  }
}
