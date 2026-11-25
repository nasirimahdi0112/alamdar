import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { MemorySystem } from '@/narrative/MemorySystem';
import type { RelationshipSystem } from '@/narrative/RelationshipSystem';
import type { CharacterId, MainCharacterId } from '@/narrative/types';
import { CharacterPortrait } from './CharacterPortrait';

const MAIN_IDS: readonly MainCharacterId[] = ['SARA', 'HAJREZA', 'MEHDI', 'FATEMEH', 'YOUSEF', 'DRNOURI'];

/**
 * ردیاب وضعیت رابطه با هر ۶ شخصیت اصلی در یک ردیف با جزئیات تاریخچه، اعتماد، احترام و خاطرات مشترک
 */
export class RelationshipTracker {
  private readonly relationshipSystem: RelationshipSystem;
  private readonly memorySystem: MemorySystem | null;
  private readonly overlay: HTMLDivElement;
  private readonly rowEl: HTMLDivElement;
  private readonly detailEl: HTMLDivElement;

  private selectedId: CharacterId = 'SARA';
  private visible = false;

  public constructor(relationshipSystem: RelationshipSystem, memorySystem?: MemorySystem) {
    this.relationshipSystem = relationshipSystem;
    this.memorySystem = memorySystem ?? null;

    this.overlay = document.createElement('div');
    this.overlay.className = 'rel-overlay';

    const panel = document.createElement('div');
    panel.className = 'rel-panel';

    const header = document.createElement('div');
    header.className = 'rel-header';

    const title = document.createElement('h2');
    title.style.margin = '0';
    title.style.fontSize = '1.35rem';
    title.textContent = 'پیوند و روابط با همراهان ۲۰۰ شب';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'dlg-skip-btn';
    closeBtn.textContent = 'بستن (R / Esc)';
    closeBtn.addEventListener('click', () => this.hide());

    header.appendChild(title);
    header.appendChild(closeBtn);

    this.rowEl = document.createElement('div');
    this.rowEl.className = 'rel-row';

    this.detailEl = document.createElement('div');
    this.detailEl.className = 'rel-detail-box';

    panel.appendChild(header);
    panel.appendChild(this.rowEl);
    panel.appendChild(this.detailEl);
    this.overlay.appendChild(panel);
    document.body.appendChild(this.overlay);
  }

  public show(): void {
    this.visible = true;
    this.overlay.classList.add('visible');
    this.update();
  }

  public hide(): void {
    this.visible = false;
    this.overlay.classList.remove('visible');
  }

  public toggle(): boolean {
    if (this.visible) {
      this.hide();
      return false;
    }
    this.show();
    return true;
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public selectCharacter(characterId: CharacterId): void {
    this.selectedId = characterId;
    this.update();
  }

  public update(): void {
    this.rowEl.innerHTML = '';

    for (const id of MAIN_IDS) {
      const rel = this.relationshipSystem.getRelationship(id);
      const profile = DIALOGUE_CONFIG.CHARACTERS[id];

      const card = document.createElement('div');
      card.className = `rel-card${this.selectedId === id ? ' selected' : ''}`;
      card.addEventListener('click', () => this.selectCharacter(id));

      const canvas = document.createElement('canvas');
      canvas.className = 'rel-mini-canvas';
      canvas.width = 96;
      canvas.height = 96;
      CharacterPortrait.renderMiniPortrait(canvas, id, rel.level >= 40 ? 'happy' : 'neutral');

      const nameEl = document.createElement('div');
      nameEl.style.fontWeight = '800';
      nameEl.style.color = profile.color;
      const badgeIcon = rel.level >= 80 ? ' ★' : rel.level >= 60 ? ' ♥' : '';
      nameEl.textContent = `${profile.name}${badgeIcon}`;

      const barTrack = document.createElement('div');
      barTrack.className = 'rel-bar-track';
      const barFill = document.createElement('div');
      barFill.className = 'rel-bar-fill';
      barFill.style.width = `${rel.level}%`;
      barFill.style.background = profile.color;
      barTrack.appendChild(barFill);

      const stageEl = document.createElement('div');
      stageEl.style.fontSize = '0.8rem';
      stageEl.style.color = '#cbd5e1';
      stageEl.textContent = `${rel.stage} · ${this.toPersianDigits(String(rel.level))}٪`;

      card.appendChild(canvas);
      card.appendChild(nameEl);
      card.appendChild(barTrack);
      card.appendChild(stageEl);
      this.rowEl.appendChild(card);
    }

    this.renderDetails();
  }

  private renderDetails(): void {
    const rel = this.relationshipSystem.getRelationship(this.selectedId);
    const profile = DIALOGUE_CONFIG.CHARACTERS[this.selectedId];
    const memories = this.memorySystem ? this.memorySystem.getMemories(this.selectedId) : [];

    this.detailEl.innerHTML = '';

    const left = document.createElement('div');
    left.innerHTML =
      `<h3 style="margin:0 0 8px 0;color:${profile.color}">${profile.name} — سطح رابطه: ${rel.stage}</h3>` +
      `<div style="font-size:0.86rem;line-height:1.9;color:#e2e8f0">` +
      `اعتماد: <b>${this.toPersianDigits(String(rel.trust))}٪</b> · ` +
      `احترام: <b>${this.toPersianDigits(String(rel.respect))}٪</b> · ` +
      `همدلی: <b>${this.toPersianDigits(String(rel.affection))}٪</b><br>` +
      `وضعیت همکاری: ${rel.level >= 80 ? 'آماده فداکاری در صحنه‌های بحرانی' : rel.level >= 60 ? 'با شما همراه می‌شود' : rel.level >= 40 ? 'به شما اعتماد دارد' : 'در حال شناخت شماست'}` +
      `</div>`;

    const right = document.createElement('div');
    const histTitle = document.createElement('div');
    histTitle.style.fontWeight = '700';
    histTitle.style.marginBottom = '6px';
    histTitle.textContent = 'تاریخچه رابطه و خاطرات مشترک';

    const list = document.createElement('div');
    list.className = 'rel-history-list';

    if (rel.history.length === 0 && memories.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'هنوز رویداد ویژه‌ای ثبت نشده است. در میدان با این شخصیت گفتگو کن.';
      list.appendChild(empty);
    } else {
      for (let i = rel.history.length - 1; i >= Math.max(0, rel.history.length - 6); i--) {
        const ev = rel.history[i];
        const row = document.createElement('div');
        const sign = ev.delta >= 0 ? '+' : '';
        row.textContent = `• شب ${this.toPersianDigits(String(ev.episode))}: ${ev.reason} (${sign}${this.toPersianDigits(String(ev.delta))})`;
        list.appendChild(row);
      }
      for (let i = memories.length - 1; i >= Math.max(0, memories.length - 4); i--) {
        const mem = memories[i];
        const row = document.createElement('div');
        row.style.color = '#fde68a';
        row.textContent = `★ ${mem.description}`;
        list.appendChild(row);
      }
    }

    right.appendChild(histTitle);
    right.appendChild(list);
    this.detailEl.appendChild(left);
    this.detailEl.appendChild(right);
  }

  private toPersianDigits(text: string): string {
    return text.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public dispose(): void {
    this.overlay.remove();
  }
}
