import type { MissionEventData, MissionEventType } from '@/mission/types';

export type MissionEventListener = (event: MissionEvent) => void;

/**
 * نماینده یک رویداد در سیستم مأموریت‌ها همراه با قابلیت انتشار به شنوندگان ثبت‌شده
 */
export class MissionEvent {
  public readonly type: MissionEventType;
  public readonly data: MissionEventData;
  public readonly timestamp: number;

  private static readonly globalListeners: Map<MissionEventType, Set<MissionEventListener>> = new Map();

  public constructor(type: MissionEventType, data: MissionEventData = {}) {
    this.type = type;
    this.data = data;
    this.timestamp = Date.now();
  }

  /** انتشار این رویداد به تمام شنوندگان سراسری نوع متناظر */
  public trigger(): void {
    const listeners = MissionEvent.globalListeners.get(this.type);
    if (!listeners) return;
    listeners.forEach((listener) => {
      listener(this);
    });
  }

  public getData(): MissionEventData {
    return this.data;
  }

  public static subscribe(type: MissionEventType, listener: MissionEventListener): void {
    let set = MissionEvent.globalListeners.get(type);
    if (!set) {
      set = new Set();
      MissionEvent.globalListeners.set(type, set);
    }
    set.add(listener);
  }

  public static unsubscribe(type: MissionEventType, listener: MissionEventListener): void {
    MissionEvent.globalListeners.get(type)?.delete(listener);
  }

  public static clearAllListeners(): void {
    MissionEvent.globalListeners.clear();
  }
}
