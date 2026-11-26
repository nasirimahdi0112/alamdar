/**
 * ردیابی دقیق درصد پیشرفت بارگذاری، تعداد آیتم‌ها و برچسب مرحله فعلی
 */
export class LoadingProgress {
  private totalItems = 0;
  private loadedItems = 0;
  private currentLabel = 'در حال آماده‌سازی...';
  private listeners: Array<(progress: number, label: string) => void> = [];

  public reset(total = 0, label = 'در حال بارگذاری...'): void {
    this.totalItems = Math.max(0, total);
    this.loadedItems = 0;
    this.currentLabel = label;
    this.notify();
  }

  public addTotal(count = 1): void {
    this.totalItems += Math.max(0, count);
    this.notify();
  }

  public markLoaded(label?: string): void {
    this.loadedItems = Math.min(this.totalItems || this.loadedItems + 1, this.loadedItems + 1);
    if (label) this.currentLabel = label;
    this.notify();
  }

  public setLabel(label: string): void {
    this.currentLabel = label;
    this.notify();
  }

  public getProgress(): number {
    if (this.totalItems <= 0) return 1;
    return Math.min(1, this.loadedItems / this.totalItems);
  }

  public getLoadedItems(): number {
    return this.loadedItems;
  }

  public getTotalItems(): number {
    return this.totalItems;
  }

  public getLabel(): string {
    return this.currentLabel;
  }

  public subscribe(cb: (progress: number, label: string) => void): () => void {
    this.listeners.push(cb);
    return () => {
      const idx = this.listeners.indexOf(cb);
      if (idx >= 0) this.listeners.splice(idx, 1);
    };
  }

  public dispose(): void {
    this.listeners.length = 0;
  }

  private notify(): void {
    const p = this.getProgress();
    for (let i = 0; i < this.listeners.length; i++) {
      this.listeners[i](p, this.currentLabel);
    }
  }
}
