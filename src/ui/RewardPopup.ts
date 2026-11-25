import type { MissionReward } from '@/mission/MissionReward';

/**
 * صفحه نیمه‌شفاف نمایش جوایز پس از تکمیل مأموریت همراه با رنگ‌بندی سطح کمیابی و دکمه ادامه
 */
export class RewardPopup {
  private readonly root: HTMLDivElement;
  private readonly titleEl: HTMLHeadingElement;
  private readonly subtitleEl: HTMLDivElement;
  private readonly listEl: HTMLDivElement;
  private visible = false;
  private onContinueCallback: (() => void) | null = null;

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'mission-modal-backdrop';
    this.root.style.display = 'none';

    const card = document.createElement('div');
    card.className = 'mission-modal-card reward-popup-card';
    card.dir = 'rtl';

    const badge = document.createElement('div');
    badge.className = 'reward-popup-badge';
    badge.textContent = '✓ مأموریت تکمیل شد!';

    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'mission-modal-title';

    this.subtitleEl = document.createElement('div');
    this.subtitleEl.className = 'mission-card-desc';

    this.listEl = document.createElement('div');
    this.listEl.className = 'reward-popup-list';

    const continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.className = 'mission-primary-btn';
    continueBtn.textContent = 'ادامه مسیر';
    continueBtn.addEventListener('click', () => this.hide());

    card.append(badge, this.titleEl, this.subtitleEl, this.listEl, continueBtn);
    this.root.appendChild(card);

    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    parent.appendChild(this.root);
  }

  public show(
    missionTitle: string,
    rewards: readonly MissionReward[],
    subtitle = 'جوایز دریافت‌شده به پیشرفت شما اضافه شدند:',
    onContinue?: () => void
  ): void {
    this.onContinueCallback = onContinue ?? null;
    this.titleEl.textContent = missionTitle;
    this.subtitleEl.textContent = subtitle;
    this.listEl.replaceChildren();

    for (const rw of rewards) {
      const row = document.createElement('div');
      row.className = 'reward-popup-row';
      row.style.borderColor = rw.getRarityColor();

      const left = document.createElement('span');
      left.textContent = `${rw.getIcon()} ${rw.getDescription()}`;

      const rarity = document.createElement('span');
      rarity.style.color = rw.getRarityColor();
      rarity.style.fontSize = '11px';
      rarity.textContent = rw.getRarityLabel();

      row.append(left, rarity);
      this.listEl.appendChild(row);
    }

    this.visible = true;
    this.root.style.display = 'flex';
  }

  public hide(): void {
    if (!this.visible) return;
    this.visible = false;
    this.root.style.display = 'none';
    const cb = this.onContinueCallback;
    this.onContinueCallback = null;
    cb?.();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public dispose(): void {
    this.root.remove();
  }
}
