import { EventMarker } from '@/calendar/EventMarker';
import type { NightEvent } from '@/night/NightEvent';

/**
 * اعلان کوتاه رویدادهای شبانه در گوشه بالا-راست صفحه با انیمیشن فید ۵ ثانیه‌ای
 */
export class EventNotification {
  private readonly root: HTMLDivElement;
  private readonly iconEl: HTMLSpanElement;
  private readonly titleEl: HTMLDivElement;
  private readonly descEl: HTMLDivElement;

  private remainingTime = 0;
  private visible = false;
  private onSoundRequest: ((eventType: string) => void) | null = null;

  public constructor(parent: HTMLElement = document.body) {
    this.root = document.createElement('div');
    this.root.className = 'night-event-toast hidden';
    this.root.setAttribute('dir', 'rtl');

    this.iconEl = document.createElement('span');
    this.iconEl.className = 'night-toast-icon';

    const textCol = document.createElement('div');
    textCol.className = 'night-toast-body';
    this.titleEl = document.createElement('div');
    this.titleEl.className = 'night-toast-title';
    this.descEl = document.createElement('div');
    this.descEl.className = 'night-toast-desc';
    textCol.append(this.titleEl, this.descEl);

    this.root.append(this.iconEl, textCol);
    parent.appendChild(this.root);
  }

  public init(onSoundRequest?: (eventType: string) => void): void {
    this.onSoundRequest = onSoundRequest ?? null;
  }

  /** نمایش اعلان ۵ ثانیه‌ای رویداد شبانه همراه با رنگ شاخص و نوای ملایم */
  public showNotification(event: NightEvent): void {
    this.iconEl.textContent = EventMarker.getIcon(event.type);
    this.root.style.borderRightColor = EventMarker.getColor(event.type);
    this.titleEl.textContent = event.title;
    this.descEl.textContent = event.description;
    this.remainingTime = 5.0;
    this.visible = true;
    this.root.classList.remove('hidden', 'fade-out');
    this.onSoundRequest?.(event.type);
  }

  public hideNotification(): void {
    this.visible = false;
    this.remainingTime = 0;
    this.root.classList.add('hidden');
  }

  public update(dt: number): void {
    if (!this.visible) return;
    this.remainingTime -= Math.max(0, dt);
    if (this.remainingTime <= 0.65) {
      this.root.classList.add('fade-out');
    }
    if (this.remainingTime <= 0) {
      this.hideNotification();
    }
  }

  public dispose(): void {
    this.root.remove();
  }
}
