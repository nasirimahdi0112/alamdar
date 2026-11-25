import type { MissionStateType } from '@/mission/types';

const STATE_LABELS: Readonly<Record<MissionStateType, string>> = {
  LOCKED: 'قفل',
  AVAILABLE: 'در دسترس',
  ACTIVE: 'فعال',
  COMPLETED: 'تکمیل‌شده',
  FAILED: 'شکست‌خورده',
  ABANDONED: 'رهاشده',
};

const STATE_COLORS: Readonly<Record<MissionStateType, string>> = {
  LOCKED: '#78909C',
  AVAILABLE: '#4FC3F7',
  ACTIVE: '#FFD700',
  COMPLETED: '#66BB6A',
  FAILED: '#EF5350',
  ABANDONED: '#FFA726',
};

const ALLOWED_TRANSITIONS: Readonly<Record<MissionStateType, readonly MissionStateType[]>> = {
  LOCKED: ['AVAILABLE', 'ACTIVE'],
  AVAILABLE: ['ACTIVE', 'LOCKED'],
  ACTIVE: ['COMPLETED', 'FAILED', 'ABANDONED'],
  COMPLETED: ['AVAILABLE', 'ACTIVE'], // برای مأموریت‌های تکرارپذیر
  FAILED: ['AVAILABLE', 'ACTIVE'],
  ABANDONED: ['AVAILABLE', 'ACTIVE'],
};

/**
 * مدیریت وضعیت و انتقال‌های معتبر چرخه حیات یک مأموریت
 */
export class MissionState {
  private current: MissionStateType;
  private lastChangedAt: number;
  private failReason = '';

  public constructor(initial: MissionStateType = 'LOCKED') {
    this.current = initial;
    this.lastChangedAt = Date.now();
  }

  public getValue(): MissionStateType {
    return this.current;
  }

  public getLabel(): string {
    return STATE_LABELS[this.current];
  }

  public getColor(): string {
    return STATE_COLORS[this.current];
  }

  public getFailReason(): string {
    return this.failReason;
  }

  public getLastChangedAt(): number {
    return this.lastChangedAt;
  }

  public canTransitionTo(next: MissionStateType): boolean {
    if (this.current === next) return true;
    return ALLOWED_TRANSITIONS[this.current].includes(next);
  }

  public transitionTo(next: MissionStateType, reason = ''): boolean {
    if (!this.canTransitionTo(next)) return false;
    this.current = next;
    this.lastChangedAt = Date.now();
    this.failReason = next === 'FAILED' ? reason : '';
    return true;
  }

  /** تنظیم مستقیم وضعیت هنگام بازیابی از حافظه ذخیره‌شده */
  public forceSet(state: MissionStateType, reason = ''): void {
    this.current = state;
    this.failReason = state === 'FAILED' ? reason : '';
    this.lastChangedAt = Date.now();
  }

  public isLocked(): boolean {
    return this.current === 'LOCKED';
  }

  public isAvailable(): boolean {
    return this.current === 'AVAILABLE';
  }

  public isActive(): boolean {
    return this.current === 'ACTIVE';
  }

  public isCompleted(): boolean {
    return this.current === 'COMPLETED';
  }

  public isFailed(): boolean {
    return this.current === 'FAILED';
  }

  public isAbandoned(): boolean {
    return this.current === 'ABANDONED';
  }
}
