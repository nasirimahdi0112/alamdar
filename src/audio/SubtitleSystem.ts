import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { CharacterId } from '@/narrative/types';

/**
 * سیستم زیرنویس فارسی راست‌به‌چپ برای دیالوگ‌ها، رویدادهای محیطی و کات‌سین‌ها
 */
export class SubtitleSystem {
  private readonly container: HTMLDivElement;
  private readonly speakerEl: HTMLSpanElement;
  private readonly textEl: HTMLSpanElement;

  private enabled = true;
  private remainingTime = 0;

  public constructor(parent?: HTMLElement) {
    const root = parent ?? document.getElementById('ui-overlay') ?? document.body;

    this.container = document.createElement('div');
    this.container.className = 'subtitle-overlay';
    this.container.dir = 'rtl';

    this.speakerEl = document.createElement('span');
    this.speakerEl.className = 'subtitle-speaker';

    this.textEl = document.createElement('span');
    this.textEl.className = 'subtitle-text';

    this.container.appendChild(this.speakerEl);
    this.container.appendChild(this.textEl);
    root.appendChild(this.container);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.hide();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /** نمایش یک زیرنویس با نام گوینده و مدت زمان خودکار */
  public show(speaker: CharacterId, text: string, duration = 4.2): void {
    if (!this.enabled || !text.trim()) return;
    const profile = DIALOGUE_CONFIG.CHARACTERS[speaker];
    this.speakerEl.textContent = `${profile.name}: `;
    this.speakerEl.style.color = profile.color;
    this.textEl.textContent = text;
    this.remainingTime = Math.max(1.5, duration);
    this.container.classList.add('visible');
  }

  public hide(): void {
    this.remainingTime = 0;
    this.container.classList.remove('visible');
  }

  public update(dt: number): void {
    if (this.remainingTime <= 0) return;
    this.remainingTime -= dt;
    if (this.remainingTime <= 0) {
      this.hide();
    }
  }

  public dispose(): void {
    this.container.remove();
  }
}
