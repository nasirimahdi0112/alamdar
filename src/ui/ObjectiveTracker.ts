import type { Mission } from '@/mission/Mission';
import type { ObjectiveType } from '@/mission/types';

const OBJECTIVE_ICONS: Readonly<Record<ObjectiveType, string>> = {
  REACH_LOCATION: '📍',
  CARRY_FLAG: '🚩',
  GATHER_CROWD: '👥',
  TALK_TO: '💬',
  SURVIVE: '🛡️',
  PROTECT: '❤️',
  COLLECT: '💎',
  CHANT: '📣',
  EXPLORE: '🧭',
  ESCORT: '🚶',
  DEFEND: '🧱',
  DELIVER: '📦',
};

/**
 * ردیاب زنده اهداف مأموریت فعال در حین بازی (نمایش/پنهان با Tab)
 */
export class ObjectiveTracker {
  private readonly root: HTMLDivElement;
  private visible = true;
  private lastSignature = '';

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'objective-tracker';
    parent.appendChild(this.root);
  }

  public update(mission: Mission | null): void {
    if (!this.visible) return;

    if (!mission) {
      if (this.lastSignature !== 'empty') {
        this.root.replaceChildren();
        this.lastSignature = 'empty';
      }
      return;
    }

    // ساخت امضای سبک برای جلوگیری از بازسازی اضافی DOM در ۶۰ فریم
    const visibleObjectives = mission.objectives.filter((o) => !o.isHidden || o.isComplete());
    const signature = visibleObjectives
      .map((o) => `${o.id}:${Math.floor(o.currentValue)}:${o.isComplete() ? 1 : 0}`)
      .join('|');

    if (signature === this.lastSignature) return;
    this.lastSignature = signature;

    this.root.replaceChildren();

    for (const obj of visibleObjectives) {
      const row = document.createElement('div');
      row.className = `objective-row${obj.isComplete() ? ' is-done' : ''}`;

      const top = document.createElement('div');
      top.className = 'objective-row-top';

      const label = document.createElement('span');
      label.className = 'objective-row-label';

      const icon = document.createElement('span');
      icon.className = obj.isComplete() ? 'objective-check' : '';
      icon.textContent = obj.isComplete() ? '✓' : OBJECTIVE_ICONS[obj.type];

      const text = document.createElement('span');
      text.textContent = obj.isOptional ? `${obj.description} (اختیاری)` : obj.description;

      label.append(icon, text);

      const val = document.createElement('span');
      val.className = 'objective-row-val';
      val.textContent = obj.getProgressText();

      top.append(label, val);
      row.appendChild(top);

      if (!obj.isComplete() && obj.targetValue > 1) {
        const bar = document.createElement('div');
        bar.className = 'objective-mini-bar';
        const fill = document.createElement('div');
        fill.style.width = `${Math.round(obj.getProgress() * 100)}%`;
        bar.appendChild(fill);
        row.appendChild(bar);
      }

      this.root.appendChild(row);
    }
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.style.display = visible ? 'flex' : 'none';
  }

  public toggle(): boolean {
    this.setVisible(!this.visible);
    return this.visible;
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public dispose(): void {
    this.root.remove();
  }
}
