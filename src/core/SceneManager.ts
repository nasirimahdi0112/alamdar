import type { Scene } from '@/config/types';

export type SceneTransitionHandler = (from: Scene | null, to: Scene) => Promise<void> | void;

/**
 * مدیریت صحنه‌های بازی، جابجایی بین صحنه‌ها و چرخه حیات هر صحنه
 */
export class SceneManager {
  private readonly scenes: Scene[] = [];
  private activeScene: Scene | null = null;
  private isSwitching = false;

  /** افزودن صحنه جدید به لیست صحنه‌ها */
  public addScene(name: string, scene: Scene): void {
    const exists = this.scenes.some((item) => item.name === name);
    if (exists) {
      this.removeScene(name);
    }
    this.scenes.push(scene);
  }

  /** حذف صحنه بر اساس نام و آزادسازی منابع آن */
  public removeScene(name: string): void {
    const index = this.scenes.findIndex((item) => item.name === name);
    if (index === -1) {
      return;
    }

    const [removed] = this.scenes.splice(index, 1);
    if (this.activeScene === removed) {
      this.activeScene = null;
    }
    removed.destroy();
  }

  /** دریافت صحنه فعال فعلی */
  public getActiveScene(): Scene | null {
    return this.activeScene;
  }

  /**
   * جابجایی به صحنه مقصد با پشتیبانی از ترنزیشن اختیاری
   */
  public async switchScene(name: string, transition?: SceneTransitionHandler): Promise<void> {
    if (this.isSwitching) {
      return;
    }

    const target = this.scenes.find((item) => item.name === name);
    if (!target) {
      throw new Error(`صحنه مورد نظر یافت نشد: ${name}`);
    }

    this.isSwitching = true;
    try {
      const previous = this.activeScene;
      if (transition) {
        await transition(previous, target);
      }

      if (previous && previous !== target) {
        previous.destroy();
      }

      await target.init();
      this.activeScene = target;
    } finally {
      this.isSwitching = false;
    }
  }

  /** به‌روزرسانی صحنه فعال */
  public update(dt: number): void {
    if (this.activeScene) {
      this.activeScene.update(dt);
    }
  }

  /** رندر صحنه فعال */
  public render(): void {
    if (this.activeScene) {
      this.activeScene.render();
    }
  }

  /** تخریب کامل تمام صحنه‌ها */
  public destroyAll(): void {
    for (const scene of this.scenes) {
      scene.destroy();
    }
    this.scenes.length = 0;
    this.activeScene = null;
  }
}
