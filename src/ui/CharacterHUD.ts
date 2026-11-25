import type { CharacterHudSnapshot, CharacterState } from '@/character/types';

const STATE_FA_LABELS: Readonly<Record<CharacterState, string>> = {
  idle: 'ایستاده',
  walking: 'در حال راه رفتن',
  running: 'در حال دویدن',
  sprinting: 'دو سرعت',
  flag_carrying: 'حامل پرچم',
  jumping: 'پرش',
  falling: 'فرود',
  landing: 'فرود',
  stumbling: 'تلو‌تلو خوردن',
  interacting: 'در حال گفتگو',
  cutscene: 'نمایش',
  dead: 'متوقف',
};

/**
 * نمایشگر اختصاصی وضعیت کاراکتر روی HUD: نام و نقش، نوار استامینا، نشانگر حمل پرچم، پیام تعامل و دیالوگ NPC
 */
export class CharacterHUD {
  private readonly root: HTMLDivElement;
  private readonly nameEl: HTMLDivElement;
  private readonly stateEl: HTMLDivElement;
  private readonly staminaFillEl: HTMLDivElement;
  private readonly staminaTextEl: HTMLSpanElement;
  private readonly flagBadgeEl: HTMLDivElement;
  private readonly itemBadgeEl: HTMLDivElement;
  private readonly promptEl: HTMLDivElement;
  private readonly dialogueBoxEl: HTMLDivElement;
  private readonly dialogueSpeakerEl: HTMLDivElement;
  private readonly dialogueTextEl: HTMLDivElement;

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'char-hud-root';

    // کارت وضعیت کاراکتر و استامینا در پایین-مرکز
    const card = document.createElement('div');
    card.className = 'char-hud-card';

    const topRow = document.createElement('div');
    topRow.className = 'char-hud-top-row';

    this.nameEl = document.createElement('div');
    this.nameEl.className = 'char-hud-name';
    this.nameEl.textContent = 'سارا';

    this.stateEl = document.createElement('div');
    this.stateEl.className = 'char-hud-state';
    this.stateEl.textContent = 'ایستاده';

    topRow.appendChild(this.nameEl);
    topRow.appendChild(this.stateEl);

    // نوار استامینا
    const staminaWrap = document.createElement('div');
    staminaWrap.className = 'char-hud-stamina-wrap';

    const staminaHeader = document.createElement('div');
    staminaHeader.className = 'char-hud-stamina-head';
    const staminaLabel = document.createElement('span');
    staminaLabel.textContent = 'استامینا';
    this.staminaTextEl = document.createElement('span');
    this.staminaTextEl.textContent = '۱۰۰٪';
    staminaHeader.appendChild(staminaLabel);
    staminaHeader.appendChild(this.staminaTextEl);

    const staminaTrack = document.createElement('div');
    staminaTrack.className = 'char-hud-stamina-track';
    this.staminaFillEl = document.createElement('div');
    this.staminaFillEl.className = 'char-hud-stamina-fill';
    staminaTrack.appendChild(this.staminaFillEl);

    staminaWrap.appendChild(staminaHeader);
    staminaWrap.appendChild(staminaTrack);

    // نشانگرهای حمل پرچم و آیتم فعال
    const badgesRow = document.createElement('div');
    badgesRow.className = 'char-hud-badges';

    this.flagBadgeEl = document.createElement('div');
    this.flagBadgeEl.className = 'char-flag-badge hidden';
    this.flagBadgeEl.innerHTML =
      '<span class="mini-iran-flag"><span></span><span></span><span></span></span><span>علم‌دار (حمل پرچم)</span>';

    this.itemBadgeEl = document.createElement('div');
    this.itemBadgeEl.className = 'char-item-badge';
    this.itemBadgeEl.textContent = '';

    badgesRow.appendChild(this.flagBadgeEl);
    badgesRow.appendChild(this.itemBadgeEl);

    card.appendChild(topRow);
    card.appendChild(staminaWrap);
    card.appendChild(badgesRow);

    // نشانگر تعامل متنی ([E] گفتگو یا [Q] برداشتن پرچم)
    this.promptEl = document.createElement('div');
    this.promptEl.className = 'char-interact-prompt hidden';

    // کادر دیالوگ هنگام گفتگو با NPC
    this.dialogueBoxEl = document.createElement('div');
    this.dialogueBoxEl.className = 'char-dialogue-box hidden';
    this.dialogueSpeakerEl = document.createElement('div');
    this.dialogueSpeakerEl.className = 'char-dialogue-speaker';
    this.dialogueTextEl = document.createElement('div');
    this.dialogueTextEl.className = 'char-dialogue-text';
    this.dialogueBoxEl.appendChild(this.dialogueSpeakerEl);
    this.dialogueBoxEl.appendChild(this.dialogueTextEl);

    this.root.appendChild(this.dialogueBoxEl);
    this.root.appendChild(this.promptEl);
    this.root.appendChild(card);
    parent.appendChild(this.root);
  }

  /** به‌روزرسانی لحظه‌ای اطلاعات کاراکتر، استامینا، پرچم، پیام تعامل و دیالوگ */
  public update(snapshot: CharacterHudSnapshot): void {
    this.nameEl.textContent = `${snapshot.displayName} · ${snapshot.occupation}`;
    this.stateEl.textContent = STATE_FA_LABELS[snapshot.state];

    const pct = Math.max(0, Math.min(100, Math.round((snapshot.stamina / Math.max(snapshot.maxStamina, 1)) * 100)));
    this.staminaFillEl.style.width = `${pct}%`;
    this.staminaTextEl.textContent = `${this.toFa(String(pct))}٪`;

    if (pct < 25) {
      this.staminaFillEl.style.background = 'linear-gradient(90deg, #dc2626, #f97316)';
    } else if (pct < 55) {
      this.staminaFillEl.style.background = 'linear-gradient(90deg, #f59e0b, #facc15)';
    } else {
      this.staminaFillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    }

    this.flagBadgeEl.classList.toggle('hidden', !snapshot.isCarryingFlag);
    this.itemBadgeEl.textContent = snapshot.activeItemName ? `وسیله: ${snapshot.activeItemName}` : '';

    if (snapshot.interactionPrompt) {
      this.promptEl.textContent = snapshot.interactionPrompt;
      this.promptEl.classList.remove('hidden');
    } else {
      this.promptEl.classList.add('hidden');
    }

    if (snapshot.dialogueText && snapshot.dialogueSpeaker) {
      this.dialogueSpeakerEl.textContent = snapshot.dialogueSpeaker;
      this.dialogueTextEl.textContent = `«${snapshot.dialogueText}»`;
      this.dialogueBoxEl.classList.remove('hidden');
    } else {
      this.dialogueBoxEl.classList.add('hidden');
    }
  }

  public setVisible(visible: boolean): void {
    this.root.style.display = visible ? 'block' : 'none';
  }

  private toFa(s: string): string {
    return s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public dispose(): void {
    this.root.remove();
  }
}
