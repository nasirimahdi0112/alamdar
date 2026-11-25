import type { EventCallback } from '@/config/types';

/**
 * گذرگاه رویدادهای درون‌موتوری بدون وابستگی و با ایمنی کامل تایپ
 */
export class EventBus {
  private readonly listeners: Map<string, Set<EventCallback<unknown>>> = new Map();

  /**
   * ثبت شنونده برای یک رویداد مشخص
   */
  public on<T>(event: string, callback: EventCallback<T>): void {
    let bucket = this.listeners.get(event);
    if (!bucket) {
      bucket = new Set();
      this.listeners.set(event, bucket);
    }
    bucket.add(callback as EventCallback<unknown>);
  }

  /**
   * حذف شنونده از یک رویداد
   */
  public off<T>(event: string, callback: EventCallback<T>): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    bucket.delete(callback as EventCallback<unknown>);
    if (bucket.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * انتشار رویداد به تمام شنوندگان ثبت‌شده
   */
  public emit<T>(event: string, data?: T): void {
    const bucket = this.listeners.get(event);
    if (!bucket) {
      return;
    }
    for (const callback of Array.from(bucket)) {
      callback(data);
    }
  }

  /**
   * ثبت شنونده یک‌باره که پس از اولین اجرا به‌طور خودکار حذف می‌شود
   */
  public once<T>(event: string, callback: EventCallback<T>): void {
    const wrapper: EventCallback<T> = (payload: T) => {
      this.off(event, wrapper);
      callback(payload);
    };
    this.on(event, wrapper);
  }

  /**
   * پاک‌سازی تمام شنوندگان برای جلوگیری از نشت حافظه
   */
  public clear(): void {
    this.listeners.clear();
  }
}
