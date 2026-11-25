import type { Achievement } from '@/progression/AchievementSystem';

interface ToastPayload {
  readonly icon: string;
  readonly heading: string;
  readonly title: string;
  readonly description: string;
}

/**
 * پاپ‌آپ اعلان دستاوردها، ارتقای سطح و رویدادهای مهم مأموریت با صف‌بندی خودکار و انیمیشن نرم
 */
export class AchievementPopup {
  private readonly root: HTMLDivElement;
  private readonly iconEl: HTMLDivElement;
  private readonly subEl: HTMLDivElement;
  private readonly nameEl: HTMLDivElement;
  private readonly descEl: HTMLDivElement;

  private readonly queue: ToastPayload[] = [];
  private activeTimer: number | null = null;

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'achievement-toast';

    this.iconEl = document.createElement('div');
    this.iconEl.className = 'achievement-toast-icon';

    const body = document.createElement('div');
    this.subEl = document.createElement('div');
    this.subEl.className = 'achievement-toast-sub';
    this.nameEl = document.createElement('div');
    this.nameEl.className = 'achievement-toast-name';
    this.descEl = document.createElement('div');
    this.descEl.className = 'achievement-toast-desc';

    body.append(this.subEl, this.nameEl, this.descEl);
    this.root.append(this.iconEl, body);
    parent.appendChild(this.root);
  }

  public showAchievement(achievement: Achievement): void {
    this.enqueue({
      icon: achievement.icon,
      heading: 'دستاورد جدید باز شد!',
      title: achievement.name,
      description: `${achievement.description} (${achievement.reward.description})`,
    });
  }

  public showNotice(icon: string, heading: string, title: string, description: string): void {
    this.enqueue({ icon, heading, title, description });
  }

  private enqueue(payload: ToastPayload): void {
    this.queue.push(payload);
    if (this.activeTimer === null) {
      this.processNext();
    }
  }

  private processNext(): void {
    const next = this.queue.shift();
    if (!next) {
      this.activeTimer = null;
      return;
    }

    this.iconEl.textContent = next.icon;
    this.subEl.textContent = next.heading;
    this.nameEl.textContent = next.title;
    this.descEl.textContent = next.description;
    this.root.classList.add('is-visible');

    this.activeTimer = window.setTimeout(() => {
      this.root.classList.remove('is-visible');
      this.activeTimer = window.setTimeout(() => {
        this.activeTimer = null;
        this.processNext();
      }, 380);
    }, 3800);
  }

  public dispose(): void {
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    this.queue.length = 0;
    this.root.remove();
  }
}
