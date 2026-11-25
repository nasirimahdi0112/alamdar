import type { CrowdEntity } from './CrowdEntity';
import type { CrowdState } from './types';

/**
 * کلاس پایه انتزاعی برای تمام رفتارهای هوش مصنوعی جمعیت با سیستم اولویت‌بندی و امکان وقفه
 */
export abstract class CrowdBehavior {
  public abstract readonly name: string;
  public abstract readonly targetState: CrowdState;
  public priority: number;

  protected constructor(basePriority: number) {
    this.priority = basePriority;
  }

  /** ورود فرد به این رفتار و تنظیم وضعیت اولیه */
  public enter(entity: CrowdEntity): void {
    entity.setState(this.targetState);
  }

  /** به‌روزرسانی فریم‌به‌فریم حرکت و وضعیت فرد در این رفتار */
  public abstract update(entity: CrowdEntity, dt: number): void;

  /** خروج تمیز از این رفتار */
  public exit(_entity: CrowdEntity): void {
    // پیاده‌سازی پیش‌فرض خالی؛ رفتارهای خاص در صورت نیاز بازنویسی می‌کنند
  }

  /** آیا رفتار با اولویت بالاتر می‌تواند این رفتار را متوقف کند؟ */
  public canInterrupt(): boolean {
    return true;
  }

  /** دریافت اولویت فعلی رفتار */
  public getPriority(): number {
    return this.priority;
  }
}
